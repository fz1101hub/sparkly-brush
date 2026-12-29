import { expect, test, type Page } from "@playwright/test";

async function completeFirstRun(page: Page) {
  await page.goto("/");
  await expect(page.getByTestId("onboarding-overlay")).toBeVisible();
  for (let pageIndex = 0; pageIndex < 4; pageIndex += 1) await page.getByTestId("onboarding-next").click();
  await page.getByTestId("starter-bloopi").click();
  await page.getByTestId("starter-confirm").click();
  await expect(page.getByTestId("today-screen")).toBeVisible();
}

test("il quiz di casa: la domanda scritta dai genitori si gioca nel quiz e si può correggere", async ({ page }) => {
  // By night the village sleeps and no game can be played.
  await page.clock.setFixedTime(new Date(2026, 11, 26, 10, 0));
  await completeFirstRun(page);
  await page.goto("/settings");
  await page.getByTestId("settings-search").fill("indovinelli");
  await page.getByTestId("settings-result-familyQuiz").click();
  await expect(page.getByTestId("family-quiz-empty")).toBeVisible();
  await page.getByTestId("family-quiz-question").fill("Come si chiamava il gatto della nonna?");
  await page.getByTestId("family-quiz-right").fill("Briciola");
  await page.getByTestId("family-quiz-wrong").fill("briciola");
  await expect(page.getByTestId("family-quiz-same")).toBeVisible();
  await expect(page.getByTestId("family-quiz-save")).toBeDisabled();
  await page.getByTestId("family-quiz-wrong").fill("Fufi");
  await page.getByTestId("family-quiz-save").click();
  await page.getByRole("button", { name: "Modifica: Come si chiamava" }).click();
  await page.getByTestId("family-quiz-fact").fill("Dormiva nel cesto del bucato.");
  await page.getByTestId("family-quiz-save").click();
  await expect(page.getByTestId("family-quiz-fact")).toHaveValue("");

  // The limit of energy is the parents' choice: without it the quiz can be tried at once.
  await page.goto("/settings?group=child");
  await page.getByTestId("village-energy-limit").click();
  await page.goto("/quiz");
  await page.getByTestId("family-quiz-start").click();
  await page.getByRole("button", { name: "Briciola" }).click();
  await expect(page.getByTestId("quiz-feedback")).toContainText("Giusto");
  await expect(page.getByText("Dormiva nel cesto del bucato.")).toBeVisible();
  await page.getByTestId("quiz-next").click();
  await expect(page.getByTestId("quiz-result")).toContainText("1 su 1");
  await expect(page.getByTestId("quiz-museum")).toHaveCount(0);
});
