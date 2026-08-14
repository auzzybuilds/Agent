import { BaseAgent } from "../BaseAgent";
import { createCeoAgent } from "./CeoAgent";
import { createCooAgent } from "./CooAgent";
import { createFinancialManagerAgent } from "./FinancialManagerAgent";
import { createMarketingManagerAgent } from "./MarketingManagerAgent";
import { createSocialMediaManagerAgent } from "./SocialMediaManagerAgent";

/** The default C-suite + department heads every Jarvis workspace starts with. */
export function createBuiltInAgents(): BaseAgent[] {
  return [
    createCeoAgent(),
    createCooAgent(),
    createFinancialManagerAgent(),
    createMarketingManagerAgent(),
    createSocialMediaManagerAgent(),
  ];
}
