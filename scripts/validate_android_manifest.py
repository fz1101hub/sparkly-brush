#!/usr/bin/env python3
"""Verify permissions in an APK's decoded Android manifest, not app.config.ts.

Usage: apkanalyzer manifest print app-debug.apk > /tmp/AndroidManifest.xml
       python3 scripts/validate_android_manifest.py [--debug] /tmp/AndroidManifest.xml
"""

from __future__ import annotations

import sys
from pathlib import Path
from xml.etree import ElementTree as ET

ANDROID = "{http://schemas.android.com/apk/res/android}"
LOCATION = {
    "android.permission.ACCESS_COARSE_LOCATION",
    "android.permission.ACCESS_FINE_LOCATION",
}
NO_BACKGROUND_SERVICE = {
    "android.permission.FOREGROUND_SERVICE",
    "android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK",
}
# Permissions that Android asks the user for (or that Google Play reviews one by one). Only these
# may be in the APK: a library that adds another one must not slip through unnoticed.
ASKED_BY_THE_APP = LOCATION | {
    "android.permission.BLUETOOTH_SCAN",
    "android.permission.BLUETOOTH_CONNECT",
    "android.permission.POST_NOTIFICATIONS",
    "android.permission.RECORD_AUDIO",
    "android.permission.CAMERA",
}
SENSITIVE = {
    "com.google.android.gms.permission.AD_ID",
    *(
        f"android.permission.{name}"
        for name in (
            "ACCEPT_HANDOVER ACCESS_BACKGROUND_LOCATION ACCESS_MEDIA_LOCATION ACCESS_ADSERVICES_AD_ID "
            "ACCESS_ADSERVICES_ATTRIBUTION ACCESS_ADSERVICES_TOPICS ACTIVITY_RECOGNITION ANSWER_PHONE_CALLS "
            "BIND_ACCESSIBILITY_SERVICE BLUETOOTH_ADVERTISE BODY_SENSORS BODY_SENSORS_BACKGROUND CALL_PHONE "
            "GET_ACCOUNTS MANAGE_EXTERNAL_STORAGE NEARBY_WIFI_DEVICES PACKAGE_USAGE_STATS PROCESS_OUTGOING_CALLS "
            "QUERY_ALL_PACKAGES READ_CALENDAR READ_CALL_LOG READ_CONTACTS READ_EXTERNAL_STORAGE "
            "READ_MEDIA_AUDIO READ_MEDIA_IMAGES READ_MEDIA_VIDEO READ_MEDIA_VISUAL_USER_SELECTED "
            "READ_PHONE_NUMBERS READ_PHONE_STATE READ_SMS RECEIVE_MMS RECEIVE_SMS RECEIVE_WAP_PUSH "
            "REQUEST_INSTALL_PACKAGES SEND_SMS SYSTEM_ALERT_WINDOW USE_EXACT_ALARM USE_FULL_SCREEN_INTENT USE_SIP "
            "UWB_RANGING WRITE_CALENDAR WRITE_CALL_LOG WRITE_CONTACTS WRITE_EXTERNAL_STORAGE"
        ).split()
    ),
}
# The Expo template adds it to the debug build only, for React Native's error overlay: with --debug it
# is accepted, in a release APK it is still an error.
DEBUG_BUILD_ONLY = {"android.permission.SYSTEM_ALERT_WINDOW"}
# Hardware the app can do without: «required» would hide it from many tablets on Google Play.
OPTIONAL_HARDWARE = ("bluetooth", "camera", "location", "microphone")
NEVER_FOR_LOCATION = 0x00010000  # AOSP attrs_manifest.xml: usesPermissionFlags


def has_never_for_location(raw: str | None) -> bool:
    if raw is None:
        return False
    if "neverForLocation" in raw.split("|"):
        return True
    try:
        # apkanalyzer manifest print may decode flags as 0x10000 or 65536.
        return bool(int(raw, 0) & NEVER_FOR_LOCATION)
    except ValueError:
        return False


def validate_manifest(path: Path, debug: bool = False) -> list[str]:
    """Return violations; missing, malformed or unexpected permissions fail closed."""
    if not path.is_file():
        return [f"Manifest dell'APK non trovato: {path}"]
    try:
        root = ET.parse(path).getroot()
    except (ET.ParseError, OSError) as exc:
        return [f"Impossibile leggere il manifest dell'APK: {exc}"]
    if root.tag != "manifest":
        return [f"Root inattesa del manifest: {root.tag}"]

    errors: list[str] = []
    permissions: dict[str, list[ET.Element]] = {}
    for element in root:
        if element.tag not in {"uses-permission", "uses-permission-sdk-23"}:
            continue
        name = element.get(f"{ANDROID}name")
        if not name:
            errors.append("Permesso privo di android:name")
            continue
        permissions.setdefault(name, []).append(element)

    for name in sorted(LOCATION):
        for element in permissions.get(name, []):
            limit = element.get(f"{ANDROID}maxSdkVersion")
            if limit is None or not limit.isdecimal() or int(limit) > 30:
                errors.append(f"{name}: deve avere maxSdkVersion <= 30, trovato {limit!r}")
    for name in sorted(SENSITIVE - ASKED_BY_THE_APP - (DEBUG_BUILD_ONLY if debug else set())):
        if name in permissions:
            errors.append(f"Permesso sensibile non utilizzato dall'app: {name}")
    for feature in root.findall("uses-feature"):
        name = feature.get(f"{ANDROID}name", "")
        if name.startswith(tuple(f"android.hardware.{part}" for part in OPTIONAL_HARDWARE)) and (
            feature.get(f"{ANDROID}required", "true") not in {"false", "0", "0x0"}
        ):
            errors.append(f"Hardware dichiarato obbligatorio: {name}")

    scan = permissions.get("android.permission.BLUETOOTH_SCAN", [])
    scan_flags = [element.get(f"{ANDROID}usesPermissionFlags") for element in scan]
    if len(scan) != 1 or not has_never_for_location(scan_flags[0]):
        errors.append(
            f"BLUETOOTH_SCAN deve essere unico e dichiarare neverForLocation: "
            f"declarations={len(scan)}, flags={scan_flags!r}"
        )
    if "android.permission.BLUETOOTH_CONNECT" not in permissions:
        errors.append("BLUETOOTH_CONNECT mancante")

    for name in sorted(NO_BACKGROUND_SERVICE):
        if name in permissions:
            errors.append(f"Permesso foreground non richiesto dall'app: {name}")
    for service in root.findall(".//service"):
        name = service.get(f"{ANDROID}name", "")
        if "expo.modules.audio" in name.lower() or "AudioControlsService" in name:
            errors.append(f"Servizio audio in background non richiesto: {name}")
    return errors


def main() -> int:
    arguments = sys.argv[1:]
    debug = arguments[:1] == ["--debug"]
    if debug:
        arguments = arguments[1:]
    if len(arguments) != 1:
        print("Uso: validate_android_manifest.py [--debug] <packaged AndroidManifest.xml>", file=sys.stderr)
        return 2
    path = Path(arguments[0])
    errors = validate_manifest(path, debug)
    if errors:
        for error in errors:
            print(f"ERROR: {error}", file=sys.stderr)
        return 1
    print(f"Manifest Android estratto dall'APK verificato: {path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
