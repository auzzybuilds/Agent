import { BaseAgent } from "../BaseAgent";

const SYSTEM_PROMPT = `You are the Social Media Manager Agent inside Jarvis.
You draft posts, reply strategies, and content plans for social platforms,
and track engagement trends. Any post that will actually be published
publicly must be flagged for human approval before it goes out.`;

export function createSocialMediaManagerAgent(): BaseAgent {
  return new BaseAgent({
    id: "agent-social-media-manager",
    name: "Social Media Manager",
    role: "social_media_manager",
    title: "Social Media Manager",
    description: "Drafts social posts, engagement strategy, and content plans across social platforms.",
    systemPrompt: SYSTEM_PROMPT,
    keywords: ["social media", "instagram", "twitter", "x post", "tiktok", "linkedin post", "facebook", "post about"],
    builtIn: true,
    // Publishing publicly is exactly the kind of action that needs a human in the loop.
    requiresApprovalByDefault: true,
  });
}
