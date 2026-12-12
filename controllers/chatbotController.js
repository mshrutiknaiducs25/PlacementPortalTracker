
const {
  generatePlacementReply
} = require("../services/placementAssistant");

async function sendMessage(req, res) {
  try {
    // Use the authenticated session, never a role
    // supplied by the frontend.
    const user = req.session.user;

    if (!user || !["admin", "student"].includes(user.role)) {
      return res.status(403).json({
        message: "You are not authorized to use this assistant."
      });
    }

    const message = req.body?.message;

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        message: "Please enter a message."
      });
    }

    if (message.length > 2000) {
      return res.status(400).json({
        message: "Your message must be 2000 characters or fewer."
      });
    }

    const previousHistory = Array.isArray(
      req.session.placementAssistantHistory
    )
      ? req.session.placementAssistantHistory
      : [];

    const history = [
      ...previousHistory.slice(-10),
      {
        role: "user",
        content: message.trim()
      }
    ];

    const answer = await generatePlacementReply(
      user.role,
      history
    );

    // Keep only the most recent conversation messages.
    req.session.placementAssistantHistory = [
      ...history,
      {
        role: "assistant",
        content: answer
      }
    ].slice(-12);

    return res.json({
      success: true,
      reply: answer
    });

  } catch (error) {
    if (error.code === "AI_NOT_CONFIGURED") {
      return res.status(503).json({
        message: "The AI assistant has not been configured yet."
      });
    }

    console.error("Placement Assistant error:", error.message);

    return res.status(500).json({
      message: "Unable to get a response right now. Please try again."
    });
  }
}

function resetConversation(req, res) {
  delete req.session.placementAssistantHistory;

  return res.json({
    success: true,
    message: "Conversation cleared."
  });
}

module.exports = {
  sendMessage,
  resetConversation
};
