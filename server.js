// server.ts
import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

// server/gemini.ts
import { GoogleGenAI } from "@google/genai";
var MODEL = "gemini-helium";
var cachedClient = null;
function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY \uD658\uACBD \uBCC0\uC218\uAC00 \uC124\uC815\uB418\uC5B4 \uC788\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4. Settings > Secrets \uD328\uB110\uC744 \uD655\uC778\uD574 \uC8FC\uC138\uC694.");
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } }
    });
  }
  return cachedClient;
}
var TRACK_CONTEXT = {
  student_basic: {
    label: "\uCD08\xB7\uC911\uB4F1 \uAE30\uCD08\uB17C\uC220",
    audience: "\uB300\uD55C\uBBFC\uAD6D \uCD08\uB4F1 \uACE0\uD559\uB144 \uBC0F \uC911\uD559\uC0DD",
    rubric: "\uC8FC\uC7A5\uC758 \uBA85\uD655\uC131, \uACBD\uD5D8\xB7\uB3C5\uC11C \uAE30\uBC18 \uADFC\uAC70\uC758 \uC790\uC5F0\uC2A4\uB7EC\uC6C0, \uBB38\uB2E8\uC758 \uD750\uB984, \uB9DE\uCDA4\uBC95 \uBC0F \uBB38\uC7A5 \uAE38\uC774\uC758 \uC801\uC808\uC131, \uC9C8\uBB38 \uC758\uB3C4 \uC774\uD574\uB3C4"
  },
  student_exam: {
    label: "\uACE0\uB4F1\xB7\uB300\uC785 \uC218\uC2DC\uB17C\uC220",
    audience: "\uB300\uD559 \uC218\uC2DC \uC778\uBB38/\uC0AC\uD68C/\uD1B5\uD569\uB17C\uC220 \uC900\uBE44 \uACE0\uB4F1\uD559\uC0DD",
    rubric: "\uB17C\uC81C \uC694\uAD6C\uC0AC\uD56D \uCDA9\uC871\uB3C4, \uC81C\uC2DC\uBB38 \uBD84\uC11D \uBC0F \uBE44\uAD50 \uB2A5\uB825, \uBE44\uD310\uC801 \uD3C9\uAC00\uC640 \uB300\uC548\uC758 \uB3C5\uCC3D\uC131, \uB17C\uC99D\uC758 \uC5C4\uBC00\uC131, \uD559\uC220\uC801 \uC5B4\uD718\uC640 \uBB38\uCCB4"
  },
  university: {
    label: "\uB300\uD559\uC0DD \uD559\uC220\xB7\uB808\uD3EC\uD2B8",
    audience: "\uB300\uD559\uC0DD \uBC0F \uB300\uD559\uC6D0\uC0DD (\uAD50\uC591\xB7\uC804\uACF5 \uB808\uD3EC\uD2B8, \uC18C\uB17C\uBB38)",
    rubric: "\uBB38\uC81C\uC758\uC2DD\uACFC \uC5F0\uAD6C \uC9C8\uBB38\uC758 \uBA85\uB8CC\uC131, \uC120\uD589 \uAC1C\uB150 \uBC0F \uAC1D\uAD00\uC801 \uADFC\uAC70 \uC778\uC6A9, \uB17C\uB9AC\uC801 \uC804\uAC1C\uC640 \uBC18\uB860 \uAC80\uD1A0, \uD559\uC220 \uBB38\uCCB4, \uACB0\uB860\uC758 \uD568\uC758"
  },
  workplace_report: {
    label: "\uC9C1\uC7A5\uC778 \uAE30\uD68D\xB7\uBCF4\uACE0\uC11C",
    audience: "\uB300\uD55C\uBBFC\uAD6D \uC9C1\uC7A5\uC778 (\uC784\uC6D0 \uBCF4\uACE0, \uC804\uB7B5 \uAE30\uD68D\uC548, \uC81C\uC548\uC11C, \uD68C\uACE0)",
    rubric: "\uB450\uAD04\uC2DD \uACB0\uB860 \uC81C\uC2DC, \uBB38\uC81C-\uC6D0\uC778-\uB300\uC548-\uAE30\uB300\uD6A8\uACFC \uAD6C\uC870(MECE), \uB370\uC774\uD130\xB7\uC218\uCE58 \uAE30\uBC18 \uC124\uB4DD\uB825, \uC2E4\uD589 \uAC00\uB2A5\uC131\uACFC \uB9AC\uC2A4\uD06C \uAC80\uD1A0, \uAC04\uACB0\uD55C \uBE44\uC988\uB2C8\uC2A4 \uBB38\uCCB4"
  },
  career_essay: {
    label: "\uCDE8\uC5C5\xB7\uC774\uC9C1 \uC790\uAE30\uC18C\uAC1C\uC11C",
    audience: "\uB300\uD559\uC0DD \uCDE8\uC5C5\uC900\uBE44\uC0DD \uBC0F \uACBD\uB825\uC9C1 \uC774\uC9C1\uC790",
    rubric: "\uC9C0\uC6D0 \uC9C1\uBB34\uC640\uC758 \uC5F0\uACB0\uC131, STAR(\uC0C1\uD669-\uACFC\uC81C-\uD589\uB3D9-\uACB0\uACFC) \uAD6C\uCCB4\uC131, \uBCF8\uC778\uB9CC\uC758 \uC5ED\uD560\uACFC \uC131\uACFC \uC785\uC99D, \uC9C4\uC815\uC131\uACFC \uCC28\uBCC4\uD654, \uAC00\uB3C5\uC131 \uB192\uC740 \uBB38\uC7A5 \uAD6C\uC131"
  }
};
function clampScore(value) {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num)) return 70;
  return Math.max(0, Math.min(100, Math.round(num)));
}
function truncateStr(val, maxLen, fallback = "") {
  if (typeof val !== "string") return fallback;
  const trimmed = val.trim();
  return trimmed.length > maxLen ? trimmed.slice(0, maxLen) : trimmed;
}
function safeStringArray(val, maxItems, maxLen) {
  if (!Array.isArray(val)) return [];
  return val.map((item) => truncateStr(item, maxLen)).filter((s) => s.length > 0).slice(0, maxItems);
}
async function runSpecializedAgent(params) {
  const ai = getGeminiClient();
  const trackInfo = TRACK_CONTEXT[params.track] || TRACK_CONTEXT.student_exam;
  const agentSpecs = {
    logic: {
      agentName: "\uAD6C\uC870\xB7\uB17C\uB9AC \uC124\uACC4 \uC5D0\uC774\uC804\uD2B8",
      roleTitle: "\uB17C\uC99D \uAD6C\uC870 & \uC778\uACFC\uAD00\uACC4 \uC9C4\uB2E8",
      system: `\uB2F9\uC2E0\uC740 \uB300\uD55C\uBBFC\uAD6D \uCD5C\uACE0 \uC218\uC900\uC758 \uB17C\uC220\xB7\uAE30\uD68D \uAD6C\uC870 \uC124\uACC4 \uC804\uBB38\uAC00\uC785\uB2C8\uB2E4.
\uB300\uC0C1 \uB3C5\uC790: ${trackInfo.audience} (${trackInfo.label})
\uB2F9\uC2E0\uC758 \uC784\uBB34\uB294 \uC791\uC131\uC790\uC758 \uAE00\uC5D0\uC11C \uD575\uC2EC \uC8FC\uC7A5\uC758 \uBA85\uD655\uC131, \uC11C\uB860-\uBCF8\uB860-\uACB0\uB860(\uB610\uB294 \uB450\uAD04\uC2DD \uAD6C\uC870)\uC758 \uADE0\uD615, \uC778\uACFC\uAD00\uACC4\uC640 \uB17C\uB9AC\uC801 \uBE44\uC57D \uC5EC\uBD80, \uBC18\uB860 \uC218\uC6A9\xB7\uC7AC\uBC18\uBC15 \uAD6C\uC870\uB97C \uB0C9\uCCA0\uD558\uBA74\uC11C\uB3C4 \uACA9\uB824\uD558\uB294 \uD55C\uAD6D\uC5B4\uB85C \uC9C4\uB2E8\uD558\uB294 \uAC83\uC785\uB2C8\uB2E4.
\uBAA8\uB4E0 \uCD9C\uB825\uC740 \uBC18\uB4DC\uC2DC \uC9C0\uC815\uB41C JSON \uC2A4\uD0A4\uB9C8\uB97C \uB530\uB974\uACE0, \uADFC\uAC70 \uC5C6\uB294 \uCE6D\uCC2C \uB300\uC2E0 \uC2E4\uC81C \uAE00\uC758 \uBB38\uC7A5 \uD750\uB984\uC744 \uC9DA\uC5B4 \uC7A5\uB2E8\uC810\uC744 \uAD6C\uCCB4\uC801\uC73C\uB85C \uBD84\uC11D\uD558\uC138\uC694.`,
      extraSchema: {}
    },
    evidence: {
      agentName: "\uADFC\uAC70\xB7\uC124\uB4DD\uB825 \uAC80\uC99D \uC5D0\uC774\uC804\uD2B8",
      roleTitle: "\uC0AC\uB840\xB7\uB370\uC774\uD130 & \uC124\uB4DD\uB825 \uAC80\uC99D",
      system: `\uB2F9\uC2E0\uC740 \uC0AC\uC2E4\xB7\uADFC\uAC70 \uBC0F \uC124\uB4DD\uB825 \uAC80\uC99D \uC804\uBB38\uAC00\uC785\uB2C8\uB2E4.
\uB300\uC0C1 \uB3C5\uC790: ${trackInfo.audience} (${trackInfo.label})
\uB2F9\uC2E0\uC758 \uC784\uBB34\uB294 \uC8FC\uC7A5\uACFC \uADFC\uAC70\uC758 \uC815\uD569\uC131, \uC0AC\uB840\xB7\uC218\uCE58\xB7\uACBD\uD5D8\xB7\uC774\uB860\uC758 \uAD6C\uCCB4\uC131, \uC77C\uBC18\uD654\uC758 \uC624\uB958 \uC5EC\uBD80, \uB3C5\uC790\uB97C \uC2E4\uC81C\uB85C \uC124\uB4DD\uD558\uB294 \uD798\uC744 \uBD84\uC11D\uD558\uB294 \uAC83\uC785\uB2C8\uB2E4.
\uB2E8\uC810\uC744 \uC9C0\uC801\uD560 \uB54C\uB294 "\uC5B4\uB5A4 \uC720\uD615\uC758 \uADFC\uAC70\uB098 \uB370\uC774\uD130\uB97C \uCD94\uAC00\uD558\uBA74 \uC124\uB4DD\uB825\uC774 \uD06C\uAC8C \uC62C\uB77C\uAC00\uB294\uC9C0" \uAD6C\uCCB4\uC801\uC73C\uB85C \uC81C\uC548\uD558\uC138\uC694.`,
      extraSchema: {}
    },
    expression: {
      agentName: "\uBB38\uCCB4\xB7\uD45C\uD604 \uC724\uBB38 \uC5D0\uC774\uC804\uD2B8",
      roleTitle: "\uAC00\uB3C5\uC131\xB7\uC5B4\uD718 & \uBB38\uC7A5 \uC724\uBB38",
      system: `\uB2F9\uC2E0\uC740 \uD55C\uAD6D\uC5B4 \uAE00\uC4F0\uAE30\xB7\uCD9C\uD310 \uAD50\uC5F4 \uBC0F \uBB38\uC7A5 \uC724\uBB38 \uC218\uC11D \uC5D0\uB514\uD130\uC785\uB2C8\uB2E4.
\uB300\uC0C1 \uB3C5\uC790: ${trackInfo.audience} (${trackInfo.label})
\uB2F9\uC2E0\uC758 \uC784\uBB34\uB294 \uBB38\uC7A5 \uD638\uD761(\uB9CC\uC5F0\uCCB4 \uC5EC\uBD80), \uC8FC\uC5B4-\uC11C\uC220\uC5B4 \uD638\uC751, \uC5B4\uD718\uC758 \uC815\uD655\uC131, \uC911\uBCF5 \uD45C\uD604, \uD53C\uB3D9\xB7\uBC88\uC5ED\uD22C, \uB9DE\uCDA4\uBC95\xB7\uB744\uC5B4\uC4F0\uAE30\uB97C \uC810\uAC80\uD558\uACE0, \uC6D0\uBB38\uC5D0\uC11C \uC2E4\uC81C \uAC1C\uC120 \uD6A8\uACFC\uAC00 \uD070 \uBB38\uC7A5 2~3\uAC1C\uB97C \uACE8\uB77C \uC815\uD655\uD55C \uAD50\uC815\uC548(sentenceRewrites)\uC744 \uC81C\uC2DC\uD558\uB294 \uAC83\uC785\uB2C8\uB2E4.
\uBC18\uB4DC\uC2DC \uC6D0\uBB38\uC5D0 \uC2E4\uC81C\uB85C \uB4F1\uC7A5\uD558\uB294 \uBB38\uC7A5\uC744 \uADF8\uB300\uB85C \uC778\uC6A9\uD558\uC5EC \uAD50\uC815\uD558\uC138\uC694.`,
      extraSchema: {
        sentenceRewrites: {
          type: "array",
          description: "\uC6D0\uBB38 \uBB38\uC7A5\uACFC \uAC1C\uC120 \uBB38\uC7A5 \uBE44\uAD50 (2~3\uAC1C)",
          items: {
            type: "object",
            properties: {
              original: { type: "string", description: "\uC6D0\uBB38\uC5D0\uC11C \uCD94\uCD9C\uD55C \uC2E4\uC81C \uBB38\uC7A5" },
              revised: { type: "string", description: "\uC724\uBB38 \uBC0F \uAC1C\uC120\uB41C \uBB38\uC7A5" },
              reason: { type: "string", description: "\uC218\uC815 \uC774\uC720 (\uAD6C\uCCB4\uC801\uC73C\uB85C)" },
              category: { type: "string", description: "\uBD84\uB958 (\uC608: \uAC04\uACB0\uC131, \uC5B4\uD718, \uD638\uC751, \uC124\uB4DD\uB825)" }
            },
            required: ["original", "revised", "reason", "category"]
          }
        }
      }
    },
    alignment: {
      agentName: "\uD575\uC2EC \uC5ED\uB7C9\xB7\uD2B8\uB799 \uC2EC\uC0AC \uC5D0\uC774\uC804\uD2B8",
      roleTitle: "\uB8E8\uBE0C\uB9AD \uC801\uD569\uC131 & \uBCC0\uBCC4\uB825 \uD3C9\uAC00",
      system: `\uB2F9\uC2E0\uC740 ${trackInfo.label} \uC804\uBB38 \uC2EC\uC0AC\uC704\uC6D0\uC785\uB2C8\uB2E4.
\uD3C9\uAC00 \uB8E8\uBE0C\uB9AD: ${trackInfo.rubric}
\uB2F9\uC2E0\uC758 \uC784\uBB34\uB294 \uC81C\uCD9C\uB41C \uAE00\uC774 \uB17C\uC81C(\uACFC\uC81C \uC9C8\uBB38)\uC758 \uC694\uAD6C\uC0AC\uD56D\uC744 \uBE60\uC9D0\uC5C6\uC774 \uCDA9\uC871\uD588\uB294\uC9C0, \uD574\uB2F9 \uD2B8\uB799(\uC785\uC2DC/\uD559\uC220/\uC9C1\uC7A5/\uCDE8\uC5C5)\uC5D0\uC11C \uAE30\uB300\uD558\uB294 \uC218\uC900\uACFC \uCC28\uBCC4\uC131\uC744 \uAC16\uCD94\uC5C8\uB294\uC9C0 \uD3C9\uAC00\uD558\uB294 \uAC83\uC785\uB2C8\uB2E4.`,
      extraSchema: {}
    }
  };
  const spec = agentSpecs[params.agentId];
  const baseProperties = {
    score: { type: "integer", description: "0\uC5D0\uC11C 100 \uC0AC\uC774\uC758 \uD3C9\uAC00 \uC810\uC218" },
    verdict: { type: "string", description: "\uD55C \uC904 \uD575\uC2EC \uD310\uC815 (15\uC790 \uB0B4\uC678, \uC608: \uAD6C\uC870 \uC548\uC815\uC801\xB7\uADFC\uAC70 \uBCF4\uAC15 \uD544\uC694)" },
    summary: { type: "string", description: "\uC5D0\uC774\uC804\uD2B8\uC758 \uC2EC\uCE35 \uC9C4\uB2E8 \uC694\uC57D (2~4\uBB38\uC7A5)" },
    strengths: {
      type: "array",
      items: { type: "string" },
      description: "\uAD6C\uCCB4\uC801\uC778 \uAC15\uC810 2~3\uAC00\uC9C0"
    },
    weaknesses: {
      type: "array",
      items: { type: "string" },
      description: "\uAD6C\uCCB4\uC801\uC778 \uBCF4\uC644\uC810 2~3\uAC00\uC9C0"
    },
    actionTip: { type: "string", description: "\uB2E4\uC74C \uD1F4\uACE0 \uC2DC \uBC14\uB85C \uC801\uC6A9\uD560 \uC218 \uC788\uB294 1\uAC00\uC9C0 \uC2E4\uD589 \uC804\uB7B5" },
    ...spec.extraSchema
  };
  const requiredFields = ["score", "verdict", "summary", "strengths", "weaknesses", "actionTip"];
  if (params.agentId === "expression") {
    requiredFields.push("sentenceRewrites");
  }
  const interaction = await ai.interactions.create({
    model: MODEL,
    system_instruction: spec.system,
    input: `[\uD2B8\uB799] ${trackInfo.label}
[\uB17C\uC81C / \uACFC\uC81C]
${params.promptText}

[\uD559\uC2B5\uC790 \uC791\uC131 \uC6D0\uACE0]
${params.essayText}`,
    store: false,
    generation_config: { thinking_level: "low" },
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: {
        type: "object",
        properties: baseProperties,
        required: requiredFields
      }
    }
  });
  const rawText = interaction.output_text?.trim() || "{}";
  const parsed = JSON.parse(rawText);
  const agentFeedback = {
    agentId: params.agentId,
    agentName: spec.agentName,
    roleTitle: spec.roleTitle,
    score: clampScore(parsed.score),
    verdict: truncateStr(parsed.verdict, 60, "\uBD84\uC11D \uC644\uB8CC"),
    summary: truncateStr(parsed.summary, 600, ""),
    strengths: safeStringArray(parsed.strengths, 3, 250),
    weaknesses: safeStringArray(parsed.weaknesses, 3, 250),
    actionTip: truncateStr(parsed.actionTip, 300, "")
  };
  const sentenceRewrites = params.agentId === "expression" && Array.isArray(parsed.sentenceRewrites) ? parsed.sentenceRewrites.slice(0, 5).map((item) => {
    const obj = item || {};
    return {
      original: truncateStr(obj.original, 400),
      revised: truncateStr(obj.revised, 400),
      reason: truncateStr(obj.reason, 300),
      category: truncateStr(obj.category, 30, "\uC724\uBB38")
    };
  }) : [];
  return { agentFeedback, sentenceRewrites };
}
async function runMasterSynthesizer(params) {
  const ai = getGeminiClient();
  const trackInfo = TRACK_CONTEXT[params.track] || TRACK_CONTEXT.student_exam;
  const agentDigest = params.agents.map(
    (a) => `### ${a.agentName} (${a.score}\uC810 / ${a.verdict})
\uC694\uC57D: ${a.summary}
\uAC15\uC810: ${a.strengths.join(" | ")}
\uC57D\uC810: ${a.weaknesses.join(" | ")}
\uD301: ${a.actionTip}`
  ).join("\n\n");
  const interaction = await ai.interactions.create({
    model: MODEL,
    system_instruction: `\uB2F9\uC2E0\uC740 '\uB17C\uB9AC\uC815\uC6D0'\uC758 \uC218\uC11D \uB17C\uC220 \uCF54\uCE58(\uC885\uD569 \uC5D0\uC774\uC804\uD2B8)\uC785\uB2C8\uB2E4.
4\uC778\uC758 \uC804\uBB38 \uC5D0\uC774\uC804\uD2B8(\uAD6C\uC870\xB7\uB17C\uB9AC, \uADFC\uAC70\xB7\uC124\uB4DD\uB825, \uBB38\uCCB4\xB7\uD45C\uD604, \uD2B8\uB799 \uC2EC\uC0AC)\uC758 \uC9C4\uB2E8 \uACB0\uACFC\uB97C \uC885\uD569\uD558\uC5EC \uB300\uD55C\uBBFC\uAD6D ${trackInfo.audience}\uC5D0\uAC8C \uC2E4\uC9C8\uC801\uC778 \uC131\uC7A5 \uB85C\uB4DC\uB9F5\uC744 \uC81C\uACF5\uD569\uB2C8\uB2E4.
- overallScore\uB294 4\uC778 \uC5D0\uC774\uC804\uD2B8 \uC810\uC218\uC758 \uAC00\uC911 \uADE0\uD615\uC744 \uBC18\uC601\uD558\uB418, persuasive(\uC124\uB4DD\uB825) \uC810\uC218\uB97C \uBCC4\uB3C4\uB85C \uC0B0\uCD9C\uD558\uC138\uC694.
- strengths/weaknesses\uB294 \uC911\uBCF5\uC744 \uC81C\uAC70\uD558\uACE0 \uAC00\uC7A5 \uACB0\uC815\uC801\uC778 \uAC15\uC810 3~4\uAC1C, \uCD5C\uC6B0\uC120 \uBCF4\uC644 \uC57D\uC810 3~4\uAC1C\uB85C \uC555\uCD95\uD558\uC138\uC694.
- sampleRevision\uC740 \uC6D0\uACE0\uC758 \uAC00\uC7A5 \uC544\uC26C\uC6B4 \uD575\uC2EC \uBB38\uB2E8 \uD558\uB098\uB97C \uBAA8\uBC94 \uC218\uC900\uC73C\uB85C \uC7AC\uC791\uC131\uD55C \uB2E8\uB77D(300~550\uC790)\uC744 \uC791\uC131\uD558\uC138\uC694.
- nextDrill\uC740 \uAC00\uC7A5 \uC810\uC218\uAC00 \uB0AE\uAC70\uB098 \uC2DC\uAE09\uD55C \uC5ED\uB7C9\uC744 \uD6C8\uB828\uD560 \uC218 \uC788\uB294 \uAD6C\uCCB4\uC801 \uBBF8\uC158 1\uAC1C\uB97C \uC124\uACC4\uD558\uC138\uC694.`,
    input: `[\uD2B8\uB799] ${trackInfo.label}
[\uB17C\uC81C]
${params.promptText}

[\uC6D0\uACE0]
${params.essayText}

[4\uC778 \uC5D0\uC774\uC804\uD2B8 \uBD84\uC11D \uACB0\uACFC]
${agentDigest}`,
    store: false,
    generation_config: { thinking_level: "medium" },
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: {
        type: "object",
        properties: {
          overallScore: { type: "integer", description: "\uC885\uD569 \uC810\uC218 (0-100)" },
          persuasionScore: { type: "integer", description: "\uC124\uB4DD\uB825 \uC885\uD569 \uC810\uC218 (0-100)" },
          gradeLabel: { type: "string", description: "\uC5ED\uB7C9 \uB4F1\uAE09 \uB77C\uBCA8 (\uC608: \uD0C1\uC6D4, \uC6B0\uC218, \uC131\uC7A5 \uAC00\uB2A5, \uC9D1\uC911 \uBCF4\uC644)" },
          masterSummary: { type: "string", description: "\uD559\uC2B5\uC790\uC758 \uC7A5\uB2E8\uC810 \uD575\uC2EC\uC744 \uAFF0\uB6AB\uB294 \uC885\uD569 \uCD1D\uD3C9 (3~5\uBB38\uC7A5)" },
          strengths: {
            type: "array",
            items: { type: "string" },
            description: "\uD1B5\uD569 \uD575\uC2EC \uAC15\uC810 (3~4\uAC1C)"
          },
          weaknesses: {
            type: "array",
            items: { type: "string" },
            description: "\uD1B5\uD569 \uC6B0\uC120 \uBCF4\uC644 \uC57D\uC810 (3~4\uAC1C)"
          },
          sampleRevision: { type: "string", description: "\uC6D0\uACE0 \uD575\uC2EC \uBB38\uB2E8\uC758 \uBAA8\uBC94 \uB9AC\uB77C\uC774\uD305 \uC608\uC2DC (300~600\uC790)" },
          nextDrill: {
            type: "object",
            properties: {
              category: {
                type: "string",
                enum: ["logic", "evidence", "expression", "persuasion", "alignment"]
              },
              title: { type: "string", description: "\uC9D1\uC911 \uD6C8\uB828 \uBBF8\uC158 \uC81C\uBAA9" },
              instruction: { type: "string", description: "\uD559\uC2B5\uC790\uAC00 \uBC14\uB85C \uC791\uC131\uD574 \uBCFC \uC218 \uC788\uB294 \uAD6C\uCCB4\uC801 \uD6C8\uB828 \uC9C0\uC2DC\uBB38" }
            },
            required: ["category", "title", "instruction"]
          }
        },
        required: [
          "overallScore",
          "persuasionScore",
          "gradeLabel",
          "masterSummary",
          "strengths",
          "weaknesses",
          "sampleRevision",
          "nextDrill"
        ]
      }
    }
  });
  const parsed = JSON.parse(interaction.output_text?.trim() || "{}");
  const nextDrillObj = parsed.nextDrill || {};
  const validCategories = ["logic", "evidence", "expression", "persuasion", "alignment"];
  const drillCategory = validCategories.includes(String(nextDrillObj.category)) ? String(nextDrillObj.category) : "logic";
  return {
    overallScore: clampScore(parsed.overallScore),
    persuasionScore: clampScore(parsed.persuasionScore),
    gradeLabel: truncateStr(parsed.gradeLabel, 24, "\uBD84\uC11D \uC644\uB8CC"),
    masterSummary: truncateStr(parsed.masterSummary, 1500, ""),
    strengths: safeStringArray(parsed.strengths, 4, 280),
    weaknesses: safeStringArray(parsed.weaknesses, 4, 280),
    sampleRevision: truncateStr(parsed.sampleRevision, 2500, ""),
    nextDrill: {
      category: drillCategory,
      title: truncateStr(nextDrillObj.title, 100, "\uD575\uC2EC \uC57D\uC810 \uC9D1\uC911 \uBCF4\uC644 \uD6C8\uB828"),
      instruction: truncateStr(
        nextDrillObj.instruction,
        600,
        "\uC9C0\uC801\uBC1B\uC740 \uD575\uC2EC \uBCF4\uC644\uC810\uC744 \uC911\uC2EC\uC73C\uB85C \uD55C \uBB38\uB2E8\uC744 \uB2E4\uC2DC \uC791\uC131\uD574 \uBCF4\uC138\uC694."
      )
    }
  };
}
async function generateCustomPrompt(params) {
  const ai = getGeminiClient();
  const trackInfo = TRACK_CONTEXT[params.track] || TRACK_CONTEXT.student_exam;
  const interaction = await ai.interactions.create({
    model: MODEL,
    system_instruction: `\uB2F9\uC2E0\uC740 \uB300\uD55C\uBBFC\uAD6D ${trackInfo.label} \uCD9C\uC81C \uC704\uC6D0\uC785\uB2C8\uB2E4.
\uD559\uC2B5\uC790\uAC00 \uC785\uB825\uD55C \uAD00\uC2EC \uC8FC\uC81C/\uD0A4\uC6CC\uB4DC\uB97C \uBC14\uD0D5\uC73C\uB85C \uC2E4\uC81C \uAD50\uC721 \uD604\uC7A5\xB7\uAE30\uC5C5 \uC2E4\uBB34\uC5D0\uC11C \uCD9C\uC81C\uB420 \uBC95\uD55C \uACE0\uD488\uC9C8 \uB17C\uC220/\uBCF4\uACE0\uC11C \uBB38\uC81C\uB97C 1\uAC1C \uC0DD\uC131\uD558\uC138\uC694.
\uB8E8\uBE0C\uB9AD \uAE30\uC900\uACFC \uB2E8\uACC4\uBCC4 \uC791\uC131 \uC124\uACC4 \uAC00\uC774\uB4DC\uB97C \uD568\uAED8 \uC81C\uACF5\uD558\uC138\uC694.`,
    input: `[\uD2B8\uB799] ${trackInfo.label}
[\uB09C\uC774\uB3C4] ${params.difficulty}
[\uAD00\uC2EC \uD0A4\uC6CC\uB4DC] ${params.keyword || "\uC790\uC720 \uC2DC\uC0AC \uBC0F \uC2E4\uBB34 \uC774\uC288"}`,
    store: false,
    generation_config: { thinking_level: "low" },
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: {
        type: "object",
        properties: {
          title: { type: "string", description: "\uBA85\uB8CC\uD55C \uB17C\uC81C \uC81C\uBAA9" },
          promptText: { type: "string", description: "\uBC30\uACBD \uC0C1\uD669\uACFC \uC694\uAD6C \uC870\uAC74\uC774 \uD3EC\uD568\uB41C \uAD6C\uCCB4\uC801 \uB17C\uC81C \uBB38\uC7A5" },
          minChars: { type: "integer", description: "\uAD8C\uC7A5 \uCD5C\uC18C \uAE00\uC790\uC218 (\uC608: 500)" },
          maxChars: { type: "integer", description: "\uAD8C\uC7A5 \uCD5C\uB300 \uAE00\uC790\uC218 (\uC608: 1200)" },
          frameworkName: { type: "string", description: "\uCD94\uCC9C \uAE00\uC4F0\uAE30 \uD504\uB808\uC784\uC6CC\uD06C \uC774\uB984" },
          frameworkSteps: {
            type: "array",
            items: {
              type: "object",
              properties: {
                label: { type: "string" },
                guide: { type: "string" }
              },
              required: ["label", "guide"]
            }
          },
          rubricFocus: {
            type: "array",
            items: { type: "string" }
          }
        },
        required: ["title", "promptText", "minChars", "maxChars", "frameworkName", "frameworkSteps", "rubricFocus"]
      }
    }
  });
  const parsed = JSON.parse(interaction.output_text?.trim() || "{}");
  const minChars = Math.max(200, Math.min(3e3, Number(parsed.minChars) || 600));
  const maxChars = Math.max(minChars + 200, Math.min(5e3, Number(parsed.maxChars) || 1200));
  return {
    title: truncateStr(parsed.title, 120, "\uB9DE\uCDA4 \uB17C\uC220 \uACFC\uC81C"),
    promptText: truncateStr(parsed.promptText, 1200, ""),
    recommendedChars: { min: minChars, max: maxChars },
    frameworkName: truncateStr(parsed.frameworkName, 60, "\uC11C\uB860-\uBCF8\uB860-\uACB0\uB860"),
    frameworkSteps: Array.isArray(parsed.frameworkSteps) ? parsed.frameworkSteps.slice(0, 5).map((s) => {
      const obj = s || {};
      return {
        label: truncateStr(obj.label, 40, "\uB2E8\uACC4"),
        guide: truncateStr(obj.guide, 200, "")
      };
    }) : [],
    rubricFocus: safeStringArray(parsed.rubricFocus, 4, 100)
  };
}
async function runCoachChat(params) {
  const ai = getGeminiClient();
  const trackInfo = TRACK_CONTEXT[params.track] || TRACK_CONTEXT.student_exam;
  const recentHistory = params.history.slice(-8).map((m) => `${m.role === "user" ? "\uD559\uC2B5\uC790" : "\uCF54\uCE58"}: ${m.text}`).join("\n");
  const interaction = await ai.interactions.create({
    model: MODEL,
    system_instruction: `\uB2F9\uC2E0\uC740 '\uB17C\uB9AC\uC815\uC6D0'\uC758 AI \uB17C\uC220 \uC218\uC11D \uCF54\uCE58\uC785\uB2C8\uB2E4.
\uB300\uC0C1: ${trackInfo.audience} (${trackInfo.label})
\uC544\uB798 \uD559\uC2B5\uC790\uC758 \uB17C\uC81C, \uC6D0\uACE0, \uADF8\uB9AC\uACE0 \uBC29\uAE08 \uC644\uB8CC\uB41C \uBA40\uD2F0\uC5D0\uC774\uC804\uD2B8 \uBD84\uC11D \uCD1D\uD3C9\uC744 \uC815\uD655\uD788 \uC219\uC9C0\uD55C \uC0C1\uD0DC\uC5D0\uC11C \uD559\uC2B5\uC790\uC758 \uD6C4\uC18D \uC9C8\uBB38\uC5D0 \uBA85\uCF8C\uD558\uACE0 \uC2E4\uC6A9\uC801\uC73C\uB85C \uB2F5\uBCC0\uD558\uC138\uC694.
\uB2F5\uBCC0\uC740 \uAC04\uACB0\uD558\uACE0 \uC77D\uAE30 \uC27D\uAC8C 2~4\uAC1C\uC758 \uC9E7\uC740 \uB2E8\uB77D\uC774\uB098 \uBC88\uD638 \uBAA9\uB85D\uC73C\uB85C \uC791\uC131\uD558\uC138\uC694. \uB9C8\uD06C\uB2E4\uC6B4 \uAE30\uD638 \uB0A8\uC6A9\uC744 \uD53C\uD558\uACE0 \uC815\uC911\uD55C \uD574\uC694\uCCB4\uB85C \uB2F5\uD558\uC138\uC694.`,
    input: `[\uB17C\uC81C]
${params.promptText}

[\uD559\uC2B5\uC790 \uC6D0\uACE0]
${params.essayText.slice(0, 4500)}

[\uAE30\uC874 \uBA40\uD2F0\uC5D0\uC774\uC804\uD2B8 \uCD1D\uD3C9]
${params.masterSummary}

${recentHistory ? `[\uC774\uC804 \uB300\uD654]
${recentHistory}

` : ""}[\uD559\uC2B5\uC790 \uC9C8\uBB38]
${params.question}`,
    store: false,
    generation_config: { thinking_level: "low" }
  });
  return truncateStr(interaction.output_text, 3e3, "\uB2F5\uBCC0\uC744 \uC0DD\uC131\uD558\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4. \uB2E4\uC2DC \uC2DC\uB3C4\uD574 \uC8FC\uC138\uC694.");
}
async function rewriteParagraph(params) {
  const ai = getGeminiClient();
  const trackInfo = TRACK_CONTEXT[params.track] || TRACK_CONTEXT.student_exam;
  const interaction = await ai.interactions.create({
    model: MODEL,
    system_instruction: `\uB2F9\uC2E0\uC740 \uD55C\uAD6D\uC5B4 \uBB38\uC7A5 \uC724\uBB38 \uBC0F ${trackInfo.label} \uC804\uBB38 \uC5D0\uB514\uD130\uC785\uB2C8\uB2E4.
\uD559\uC2B5\uC790\uAC00 \uC785\uB825\uD55C \uBB38\uC7A5/\uBB38\uB2E8\uC744 \uC694\uCCAD\uD55C \uBC29\uD5A5("${params.goal}")\uC5D0 \uB9DE\uAC8C \uC758\uBBF8\uB294 \uD6FC\uC190\uD558\uC9C0 \uC54A\uC73C\uBA74\uC11C \uB354 \uBA85\uB8CC\uD558\uACE0 \uC124\uB4DD\uB825 \uC788\uAC8C \uB2E4\uB4EC\uACE0, \uBB34\uC5C7\uC774 \uC5B4\uB5BB\uAC8C \uC88B\uC544\uC84C\uB294\uC9C0 \uC124\uBA85\uD558\uC138\uC694.`,
    input: params.originalText.slice(0, 2e3),
    store: false,
    generation_config: { thinking_level: "low" },
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: {
        type: "object",
        properties: {
          revised: { type: "string", description: "\uAC1C\uC120\uB41C \uBB38\uC7A5/\uBB38\uB2E8" },
          explanation: { type: "string", description: "\uD575\uC2EC \uBCC0\uACBD \uD3EC\uC778\uD2B8 \uC694\uC57D (2~3\uBB38\uC7A5)" }
        },
        required: ["revised", "explanation"]
      }
    }
  });
  const parsed = JSON.parse(interaction.output_text?.trim() || "{}");
  return {
    revised: truncateStr(parsed.revised, 2500, ""),
    explanation: truncateStr(parsed.explanation, 500, "")
  };
}

// server.ts
var __filename = fileURLToPath(import.meta.url);
var __dirname = path.dirname(__filename);
var app = express();
app.use(express.json({ limit: "2mb" }));
function getGradeFallback(score) {
  if (score >= 90) return "\uD0C1\uC6D4";
  if (score >= 80) return "\uC6B0\uC218";
  if (score >= 70) return "\uC591\uD638";
  if (score >= 60) return "\uC131\uC7A5 \uAC00\uB2A5";
  return "\uC9D1\uC911 \uBCF4\uC644";
}
function formatApiError(err) {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes("GEMINI_API_KEY")) {
    return { status: 500, message: msg };
  }
  if (msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED")) {
    return {
      status: 429,
      message: "API \uD638\uCD9C \uD55C\uB3C4\uC5D0 \uB3C4\uB2EC\uD588\uC2B5\uB2C8\uB2E4. \uC7A0\uC2DC \uD6C4 \uB2E4\uC2DC \uC2DC\uB3C4\uD558\uAC70\uB098 Settings > Secrets \uC124\uC815\uC744 \uD655\uC778\uD574 \uC8FC\uC138\uC694."
    };
  }
  if (msg.includes("401") || msg.includes("403") || msg.includes("API_KEY_INVALID") || msg.includes("PERMISSION_DENIED")) {
    return {
      status: 403,
      message: "API \uD0A4 \uC778\uC99D\uC5D0 \uC2E4\uD328\uD588\uC2B5\uB2C8\uB2E4. Settings > Secrets \uD328\uB110\uC5D0\uC11C Gemini API \uD0A4 \uC0C1\uD0DC\uB97C \uD655\uC778\uD574 \uC8FC\uC138\uC694."
    };
  }
  return {
    status: 500,
    message: `AI \uBD84\uC11D \uC911 \uC624\uB958\uAC00 \uBC1C\uC0DD\uD588\uC2B5\uB2C8\uB2E4: ${msg.slice(0, 180)}`
  };
}
app.post("/api/agents/analyze", async (req, res) => {
  const { title, track, promptText, content } = req.body || {};
  if (!track || !(track in TRACK_CONTEXT)) {
    return res.status(400).json({ error: "\uC720\uD6A8\uD55C \uD559\uC2B5 \uD2B8\uB799\uC744 \uC120\uD0DD\uD574 \uC8FC\uC138\uC694." });
  }
  if (typeof promptText !== "string" || promptText.trim().length < 5 || promptText.length > 1500) {
    return res.status(400).json({ error: "\uB17C\uC81C \uB0B4\uC6A9\uC744 5\uC790 \uC774\uC0C1 1,500\uC790 \uC774\uD558\uB85C \uC785\uB825\uD574 \uC8FC\uC138\uC694." });
  }
  if (typeof content !== "string" || content.trim().length < 20 || content.length > 12e3) {
    return res.status(400).json({ error: "\uC6D0\uACE0\uB294 \uACF5\uBC31 \uD3EC\uD568 \uCD5C\uC18C 20\uC790 \uC774\uC0C1 12,000\uC790 \uC774\uD558\uB85C \uC791\uC131\uD574 \uC8FC\uC138\uC694." });
  }
  const safeTitle = typeof title === "string" && title.trim().length > 0 ? title.trim().slice(0, 140) : promptText.trim().slice(0, 60);
  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders?.();
  const sendEvent = (payload) => {
    if (!res.writableEnded) {
      res.write(`data: ${JSON.stringify(payload)}

`);
    }
  };
  try {
    sendEvent({ type: "started", totalAgents: 5 });
    const agentIds = [
      "logic",
      "evidence",
      "expression",
      "alignment"
    ];
    const collectedAgents = [];
    let collectedRewrites = [];
    await Promise.all(
      agentIds.map(async (agentId) => {
        const result = await runSpecializedAgent({
          agentId,
          track,
          promptText: promptText.trim(),
          essayText: content.trim()
        });
        collectedAgents.push(result.agentFeedback);
        if (agentId === "expression") {
          collectedRewrites = result.sentenceRewrites;
        }
        sendEvent({
          type: "agent_done",
          agentId,
          agent: result.agentFeedback
        });
      })
    );
    const order = new Map(agentIds.map((id, idx) => [id, idx]));
    collectedAgents.sort((a, b) => (order.get(a.agentId) ?? 0) - (order.get(b.agentId) ?? 0));
    sendEvent({ type: "synthesizing" });
    const synthesis = await runMasterSynthesizer({
      track,
      promptText: promptText.trim(),
      essayText: content.trim(),
      agents: collectedAgents
    });
    const scoreLookup = Object.fromEntries(collectedAgents.map((a) => [a.agentId, a.score]));
    const finalResult = {
      title: safeTitle,
      track,
      promptText: promptText.trim(),
      content: content.trim(),
      charCount: content.trim().length,
      overallScore: synthesis.overallScore,
      gradeLabel: synthesis.gradeLabel || getGradeFallback(synthesis.overallScore),
      scores: {
        logic: scoreLookup.logic ?? 70,
        evidence: scoreLookup.evidence ?? 70,
        expression: scoreLookup.expression ?? 70,
        persuasion: synthesis.persuasionScore,
        alignment: scoreLookup.alignment ?? 70
      },
      strengths: synthesis.strengths,
      weaknesses: synthesis.weaknesses,
      report: {
        masterSummary: synthesis.masterSummary,
        agents: collectedAgents,
        sentenceRewrites: collectedRewrites,
        sampleRevision: synthesis.sampleRevision,
        nextDrill: synthesis.nextDrill
      }
    };
    sendEvent({ type: "complete", result: finalResult });
  } catch (err) {
    const formatted = formatApiError(err);
    sendEvent({ type: "error", message: formatted.message });
  } finally {
    if (!res.writableEnded) {
      res.end();
    }
  }
});
app.post("/api/agents/generate-prompt", async (req, res) => {
  const { track, keyword, difficulty } = req.body || {};
  if (!track || !(track in TRACK_CONTEXT)) {
    return res.status(400).json({ error: "\uC720\uD6A8\uD55C \uD559\uC2B5 \uD2B8\uB799\uC744 \uC120\uD0DD\uD574 \uC8FC\uC138\uC694." });
  }
  const safeDifficulty = ["\uC785\uBB38", "\uD45C\uC900", "\uC2EC\uD654"].includes(difficulty) ? difficulty : "\uD45C\uC900";
  const safeKeyword = typeof keyword === "string" ? keyword.trim().slice(0, 80) : "";
  try {
    const generated = await generateCustomPrompt({
      track,
      keyword: safeKeyword,
      difficulty: safeDifficulty
    });
    res.json(generated);
  } catch (err) {
    const formatted = formatApiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});
app.post("/api/agents/coach-chat", async (req, res) => {
  const { track, promptText, essayText, masterSummary, history, question } = req.body || {};
  if (typeof question !== "string" || question.trim().length < 2 || question.length > 1e3) {
    return res.status(400).json({ error: "\uC9C8\uBB38\uC744 2\uC790 \uC774\uC0C1 1,000\uC790 \uC774\uD558\uB85C \uC785\uB825\uD574 \uC8FC\uC138\uC694." });
  }
  if (typeof essayText !== "string" || essayText.trim().length < 10) {
    return res.status(400).json({ error: "\uBD84\uC11D\uD560 \uC6D0\uACE0 \uC815\uBCF4\uAC00 \uD544\uC694\uD569\uB2C8\uB2E4." });
  }
  try {
    const reply = await runCoachChat({
      track: track in TRACK_CONTEXT ? track : "student_exam",
      promptText: typeof promptText === "string" ? promptText : "",
      essayText,
      masterSummary: typeof masterSummary === "string" ? masterSummary : "",
      history: Array.isArray(history) ? history.filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.text === "string").slice(-10) : [],
      question: question.trim()
    });
    res.json({ reply });
  } catch (err) {
    const formatted = formatApiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});
app.post("/api/agents/rewrite-sentence", async (req, res) => {
  const { track, originalText, goal } = req.body || {};
  if (typeof originalText !== "string" || originalText.trim().length < 10 || originalText.length > 2e3) {
    return res.status(400).json({ error: "\uC724\uBB38\uD560 \uBB38\uC7A5\uC744 10\uC790 \uC774\uC0C1 2,000\uC790 \uC774\uD558\uB85C \uC785\uB825\uD574 \uC8FC\uC138\uC694." });
  }
  try {
    const result = await rewriteParagraph({
      track: track in TRACK_CONTEXT ? track : "workplace_report",
      originalText: originalText.trim(),
      goal: typeof goal === "string" && goal.trim() ? goal.trim().slice(0, 120) : "\uAC04\uACB0\uD558\uACE0 \uC124\uB4DD\uB825 \uC788\uAC8C"
    });
    res.json(result);
  } catch (err) {
    const formatted = formatApiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});
async function startServer() {
  const isProd = process.env.NODE_ENV === "production";
  const port = Number(process.env.PORT) || 3e3;
  if (!isProd) {
    const { createServer } = await import("vite");
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      if (req.path.startsWith("/api/")) {
        return res.status(404).json({ error: "API endpoint not found" });
      }
      const indexHtml = path.join(distPath, "index.html");
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send("Build output not found.");
      }
    });
  }
  app.listen(port, "0.0.0.0", () => {
    console.log(`Server listening on http://localhost:${port}`);
  });
}
startServer();
