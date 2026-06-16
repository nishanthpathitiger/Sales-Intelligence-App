import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "50mb" }));

// Initialize Gemini safely
let ai: GoogleGenAI | null = null;
try {
  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey && apiKey !== "MY_GEMINI_API_KEY") {
    ai = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
} catch (err) {
  console.error("Failed to initialize GoogleGenAI:", err);
}

// REST route for business insights
app.post("/api/insights", async (req, res) => {
  try {
    const { chartContext, kpis, regionalPerformance, categoryPerformance, underperformingStores, highReturnRefundCategories, filters, extraData } = req.body;
    const activeContext = chartContext || "generic";

    if (!ai) {
      // High-quality dynamic fallback markdown reporter tailored per active chartContext
      let fallbackText = "";

      if (activeContext === "weekly_trend") {
        const weeksCount = extraData?.weeklyData ? extraData.weeklyData.length : 0;
        const totalNet = kpis?.netSales || 0;
        const totalRet = kpis?.returnSales || 0;
        const returnRateVal = kpis?.returnRate || 0;

        fallbackText = `### 📅 Weekly Sales Velocity & Returns Trend

This trend diagnostic examines sales pace and return rates across active weeks.

#### 📈 key Performance Facts
- **Timeline Screened**: Reviewed trend status over the last **${weeksCount}** weeks.
- **Net Revenue**: Total Sales generated is **₹${Number(totalNet).toLocaleString("en-IN", {maximumFractionDigits: 0})}**. 
- **Return Leakage**: Customer returns totaled a significant **₹${Number(totalRet).toLocaleString("en-IN", {maximumFractionDigits: 0})}** (representing **${Number(returnRateVal).toFixed(1)}%** of sales).

#### 💡 Actionable Insights & How to Follow Them
1. **Reduce Logistics Transit Damage**
   * **The Issue**: Returns tend to increase in peak weeks indicating strain on logistics.
   * **How to follow / act on this**: Audit the packaging design at the primary regional warehouse. Swap standard polybag mailers with bubble-wrapped envelopes for categories showing more than a 5% return rate. Inspect items on receiving dock to confirm courier fault.
2. **Setup Dynamic Plan Adjustments**
   * **The Issue**: Static weekly targets fail to account for weather or regional holiday fluctuations.
   * **How to follow / act on this**: Direct your regional planning leads to apply a ±10% local weight multiplier on historical weekly baselines rather than flat target lines.`;
      } 
      else if (activeContext === "regional_share") {
        const topReg = regionalPerformance && regionalPerformance.length > 0 ? regionalPerformance[0] : null;
        const bottomReg = regionalPerformance && regionalPerformance.length > 1 ? regionalPerformance[regionalPerformance.length - 1] : null;
        const topAchievement = topReg ? (topReg.achievementRate !== undefined ? topReg.achievementRate : topReg.achievement) : 0;
        const bottomAchievement = bottomReg ? (bottomReg.achievementRate !== undefined ? bottomReg.achievementRate : bottomReg.achievement) : 0;

        fallbackText = `### 🗺️ Regional Footprint & Target Achievement

Analysis of geographically filtered performance divisions and target accomplishments.

#### 🏆 Regional Operational Insights
- **Top Region**: **${topReg ? topReg.region : "Primary Sector"}** is the leader with Net Sales of **₹${Number(topReg?.sales || 0).toLocaleString("en-IN", {maximumFractionDigits: 0})}** achieving **${Number(topAchievement).toFixed(1)}%** of its sales plan.
- **Lagging Region**: **${bottomReg ? bottomReg.region : "Secondary Sector"}** represents our largest area of improvement with Net Sales of **₹${Number(bottomReg?.sales || 0).toLocaleString("en-IN", {maximumFractionDigits: 0})}** (**${Number(bottomAchievement).toFixed(1)}%** target plan met).

#### 💡 Actionable Insights & How to Follow Them
1. **Optimize Inventory Transfers to Prevent Stockouts**
   * **The Issue**: High-performing regions are running out of high-demand stock while lagging regions hold excess inventory.
   * **How to follow / act on this**: Initiate an immediate inter-depot stock transfer. Instruct logistics officers to ship 20% of the slow-moving stock (e.g. Apparel or electronics) from the underperforming **${bottomReg ? bottomReg.region : "Lagging"}** region to top-performing stores in **${topReg ? topReg.region : "Leader"}** region.
2. **Run Localized Customer Promotions**
   * **The Issue**: Sluggish performance in lagging zones is due to low local footfall.
   * **How to follow / act on this**: Launch a targeted localized SMS and email promo offering a special 10% weekend shopping voucher specifically for customers near stores in the **${bottomReg ? bottomReg.region : "underperforming"}** region.`;
      } 
      else if (activeContext === "division_inventory") {
        const topCategory = categoryPerformance && categoryPerformance.length > 0 ? categoryPerformance[0] : null;

        fallbackText = `### 📦 Division Sales Mix & Stockout Vulnerability

Analysis of product categories, margin health, markdowns, and out-of-stock risk rates.

#### 🏷️ Product Performance Core
- **Top Revenue Division**: **${topCategory ? topCategory.category : "Core Category"}** is the largest commercial division with total Net Sales of **₹${Number(topCategory?.sales || 0).toLocaleString("en-IN", {maximumFractionDigits: 0})}**.
- **Discount & Markdown Burden**: Total money marked down reached **₹${Number(kpis?.discountAmount || 0).toLocaleString("en-IN", {maximumFractionDigits: 0})}** (discount rate of **${Number(kpis?.discountRate || 0).toFixed(1)}%**).
- **Return Loss**: Returns across categories cost **₹${Number(kpis?.returnSales || 0).toLocaleString("en-IN", {maximumFractionDigits: 0})}**.

#### 💡 Actionable Insights & How to Follow Them
1. **Safeguard Margin Against Pre-emptive Discounting**
   * **The Issue**: Automated markdown schedules are reducing the selling price of items that are already top sellers.
   * **How to follow / act on this**: Stop pre-emptive promo run-downs for the **${topCategory ? topCategory.category : "highest-velocity"}** category. Maintain a strict minimum threshold of 80% original price on top-selling SKUs and restrict promo codes to slow-moving slow-sellers only.
2. **Deploy Safety Stock Triggers**
   * **The Issue**: Stockouts represent significant uncaptured sales opportunities.
   * **How to follow / act on this**: Set your merchandise management software to auto-notify the procurement desk when active stock-on-hand drops to a 10-day selling average level (previously 4-day). This grants our supply chain an additional week of lead time.`;
      } 
      else {
        // store_leaderboard
        fallbackText = `### 🏪 Individual Store Execution & Target Deficits

Review of network store leaderboard performance and plan shortfalls.

#### 🏪 Store Performance Rankings
- **Store Leaders**: Top-performing stores are safely exceeding their sales quota plans.
- **Deficit Store Alerts**: There are **${underperformingStores && underperformingStores.length > 0 ? underperformingStores.length : 0}** store locations currently failing to meet their plan goals.
- **Network Gap**: Gaps exist between low-performing stores and regional expectations.

#### 💡 Actionable Insights & How to Follow Them
1. **Setup Flagship Store Mentorship Circles**
   * **The Issue**: Underperforming stores struggle with low ATV (Average Ticket Value) due to untrained floor staff.
   * **How to follow / act on this**: Partner the manager of the lowest-performing store (e.g. Store #${underperformingStores?.[0]?.storeId || "S003"} in ${underperformingStores?.[0]?.city || "active region"}) with the director of the region's top-performing flagship store. Conduct weekly joint video calls to share specific active selling methods.
2. **Redistribute Store Staff Hours**
   * **The Issue**: Customer conversion rates drop during peak weekend traffic hours due to short staffing.
   * **How to follow / act on this**: Reallocate 15% of staff shift hours from low-traffic Monday/Tuesday mornings to high-velocity Friday/Saturday evening shopping blocks.`;
      }

      return res.status(200).json({
        isLiveAI: false,
        insights: fallbackText
      });
    }

    // GEMINI ACTIVE - Tailor system instructions and prompts for specific charts
    let systemPrompt = "";
    let promptText = "";

    const commonGuidelines = `
CRITICAL GENERAL INSTRUCTIONS:
1. ALWAYS use Indian Rupees (₹) as the currency symbol for all monetary figures mentioned.
2. ALWAYS format numbers using the Indian numbering system format (e.g., ₹7,81,11,202 or Lakhs/Crores where appropriate). NEVER use dollar signs or raw unformatted numbers.
3. Keep the language extremely straightforward, simple, friendly, and easy to understand.
4. Avoid complex retail/financial jargon. Present everything in a clear, brief, structured executive bullet list.
5. In addition to pointing out the issue, you MUST write a distinct section for each insight called "💡 HOW TO FOLLOW / ACT ON THIS:" with clear, step-by-step instructions that a local manager can immediately execute tomorrow.
`;

    if (activeContext === "weekly_trend") {
      systemPrompt = `You are a friendly Retail Sales Advisor. Analyze weekly sales speeds, returns, and patterns. ${commonGuidelines}`;
      
      promptText = `Please review this Consolidated Weekly Sales Trend report.
- Active filters: ${JSON.stringify(filters || {}, null, 1)}
- Overall KPI Stats (all values in Indian Rupees '₹'):
  * Net Sales: ₹${Number(kpis?.netSales || 0).toLocaleString("en-IN", {maximumFractionDigits: 0})}
  * Paced Achievement: ${Number(kpis?.achievementRate || 0).toFixed(1)}%
  * Return Rate: ${Number(kpis?.returnRate || 0).toFixed(2)}% (Total Returns Cost: ₹${Number(kpis?.returnSales || 0).toLocaleString("en-IN", {maximumFractionDigits: 0})})
- Weekly Trend Data Structure: ${JSON.stringify(extraData?.weeklyData || [], null, 1)}

Based on this, draft an executive time-series summary titled "📅 WEEKLY MOMENTUM REVIEW":
1. State the weekly revenue velocity in straightforward words.
2. Clearly explain the return rate trend and its exact impact.
3. Suggest 2 straightforward actions to control returns, each accompanied by a "💡 HOW TO FOLLOW / ACT ON THIS:" step-by-step guideline.`;
    } 
    else if (activeContext === "regional_share") {
      systemPrompt = `You are a friendly Regional Retail Operations Advisor. Analyze geographical metrics, local market shares, and achievements. ${commonGuidelines}`;

      promptText = `Please review this Regional Footprint and Share report.
- Active filters: ${JSON.stringify(filters || {}, null, 1)}
- Overall Paced Target: ₹${Number(kpis?.targetSales || 0).toLocaleString("en-IN", {maximumFractionDigits: 0})}
- Regional Sales & Achievement Dataset (all values in Indian Rupees '₹'): ${JSON.stringify(regionalPerformance || [], null, 1)}

Based on this, draft an executive regional analysis titled "🗺️ GEOGRAPHICAL FOOTPRINT REVIEW":
1. State which region is top-performing and which is lagging in very clear, human terms.
2. Present their exact Net Sales and plan metrics in Indian Rupees (₹).
3. Formulate 2 strategic suggestions, each with an exact "💡 HOW TO FOLLOW / ACT ON THIS:" step-by-step checklist.`;
    } 
    else if (activeContext === "division_inventory") {
      systemPrompt = `You are a friendly Merchandising and Inventory Optimization Advisor. Analyze department sales, markdown impact, and stockouts. ${commonGuidelines}`;

      promptText = `Please review this Merchandise and Stockout Risk report.
- Active filters: ${JSON.stringify(filters || {}, null, 1)}
- Overall Discount Leakage: ${Number(kpis?.discountRate || 0).toFixed(1)}% (Total Markdown: ₹${Number(kpis?.discountAmount || 0).toLocaleString("en-IN", {maximumFractionDigits: 0})})
- Division/Category Sales Mix & Returns: ${JSON.stringify(categoryPerformance || [], null, 1)}
- Stockout Risk Rates per Category: ${JSON.stringify(extraData?.stockoutRiskData || [], null, 1)}

Based on this, draft an executive category brief titled "📦 MERCHANDISE & STOCKOUT AUDIT":
1. Highlight the best-selling product category and its markdown rate.
2. Clearly explain which categories are at high risk of stockouts and what that means.
3. Provide 2 simple merchandise recommendations, each with a clear "💡 HOW TO FOLLOW / ACT ON THIS:" step-by-step guideline.`;
    } 
    else {
      // store_leaderboard
      systemPrompt = `You are a friendly Retail Store Performance Advisor. Contrast store metrics, flag store deficits, and track plans. ${commonGuidelines}`;

      promptText = `Please review this Store Leaderboard and Targets report.
- Active filters: ${JSON.stringify(filters || {}, null, 1)}
- Network Target Achievement: ${Number(kpis?.achievementRate || 0).toFixed(1)}%
- Underperforming Stores: ${JSON.stringify(underperformingStores || [], null, 1)}
- Overall Store Sales & Target Levels: ${JSON.stringify(extraData?.storeLeaderboard || [], null, 1)}

Based on this, draft an executive store review titled "🏪 STORE PERFORMANCE DIAGNOSTIC":
1. Call out the top-performing store and its metrics.
2. Group any underperforming store locations, stating their absolute deficit in Rupees.
3. Suggest 2 operational tactics, each with a clear "💡 HOW TO FOLLOW / ACT ON THIS:" step-by-step action guideline.`;
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: promptText,
      config: {
        systemInstruction: systemPrompt,
        temperature: 0.2,
      },
    });

    res.json({
      isLiveAI: true,
      insights: response.text
    });

  } catch (error: any) {
    console.error("Gemini Insight Generation Error:", error);
    res.status(500).json({ error: error.message || "An error occurred during insight generation." });
  }
});

// Start the Express server
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
