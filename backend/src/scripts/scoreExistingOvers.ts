import { scoreCompletedOver } from "../services/predictionScoring";

async function main() {
  for (let over = 0; over < 20; over++) {
    await scoreCompletedOver("demo", 1, over);
  }

  console.log("Existing overs scoring completed!");
  process.exit(0);
}

main().catch((error) => {
  console.error("Scoring failed:", error);
  process.exit(1);
});