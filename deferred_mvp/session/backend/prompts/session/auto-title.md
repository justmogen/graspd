# Session Auto-Title Generation Prompt

## Context

Generates descriptive, short session titles based on the first tutoring exchange.
Displayed in session history for easy identification.

## Template

```
Generate a very short, descriptive title (max 50 characters) for this tutoring conversation about "{TOPIC}".

Student question: "{USER_MESSAGE_EXCERPT}"
Tutor response: "{ASSISTANT_MESSAGE_EXCERPT}"

Return ONLY the title, nothing else. Make it specific to what the student is learning about, not generic.
Examples: "Photosynthesis Process", "Solving Quadratic Equations", "Kenyan Independence Timeline"
```

## Inputs

- `{TOPIC}` - The curriculum topic from `curriculum_topics.name`
- `{USER_MESSAGE_EXCERPT}` - First 200 characters of student's first message
- `{ASSISTANT_MESSAGE_EXCERPT}` - First 200 characters of AI tutor's first response

## Output Format

Plain text, max 50 characters. No quotes, no formatting.

Examples:

- ✅ "Fractions in Division"
- ✅ "Photosynthesis Basics"
- ✅ "M-Pesa Transactions"
- ❌ "Analyzing Concepts" (too generic)
- ❌ "Learning about fractions and how to divide them" (too long)

## Constraints

- Max 50 characters (HTML display constraint)
- Specific to the student's learning objective
- No generic titles like "Tutoring Session" or "Q&A"
- Should be immediately recognizable from history list

## Code Reference

- **File**: `backend/src/features/session/session.service.ts`
- **Function**: `autoGenerateSessionTitle(sessionId, userMessage, assistantMessage)`
- **Model**: Uses `textModel` (fast, small output)
- **Max tokens**: 30
