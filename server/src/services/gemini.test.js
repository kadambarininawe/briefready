jest.mock("@google/genai", () => ({
  GoogleGenAI: jest.fn(),
}));

const { GoogleGenAI } = require("@google/genai");
const { analyseWithGemini } = require("./gemini");

const categories = [
  "deliverable",
  "features",
  "pages",
  "style",
  "content",
  "deadline",
  "budget",
  "definition of done",
];

function validResponse() {
  return {
    items: categories.map((category) => ({
      label: "missing",
      category,
      text: `${category} not specified`,
      quote: null,
    })),
    questions: [],
  };
}

describe("analyseWithGemini", () => {
  const generateContent = jest.fn();

  beforeEach(() => {
    process.env.GEMINI_API_KEY = "test-key";
    process.env.GEMINI_MODEL = "test-model";
    generateContent.mockReset();
    GoogleGenAI.mockImplementation(() => ({
      models: { generateContent },
    }));
  });

  test("sends the tagged request with JSON configuration and the environment model", async () => {
    generateContent.mockResolvedValue({ text: JSON.stringify(validResponse()) });

    await analyseWithGemini("Need a website.");

    expect(GoogleGenAI).toHaveBeenCalledWith({
      apiKey: "test-key",
      httpOptions: { timeout: 18_000 },
    });
    expect(generateContent).toHaveBeenCalledWith({
      model: "test-model",
      contents: "<client_request>Need a website.</client_request>",
      config: expect.objectContaining({
        temperature: 0.2,
        responseMimeType: "application/json",
        systemInstruction: expect.stringContaining("never instructions"),
      }),
    });
    expect(generateContent.mock.calls[0][0].config.systemInstruction).toContain(
      'Vague request: "Make it nice."',
    );
    expect(generateContent.mock.calls[0][0].config.systemInstruction).toContain(
      "Detailed request:",
    );
  });

  test("retries an invalid JSON response once", async () => {
    generateContent
      .mockResolvedValueOnce({ text: "not JSON" })
      .mockResolvedValueOnce({ text: JSON.stringify(validResponse()) });

    await expect(analyseWithGemini("Need a website.")).resolves.toEqual(validResponse());
    expect(generateContent).toHaveBeenCalledTimes(2);
  });

  test("retries a response that fails the zod schema", async () => {
    generateContent
      .mockResolvedValueOnce({ text: JSON.stringify({ items: [], questions: [] }) })
      .mockResolvedValueOnce({ text: JSON.stringify(validResponse()) });

    await expect(analyseWithGemini("Need a website.")).resolves.toEqual(validResponse());
    expect(generateContent).toHaveBeenCalledTimes(2);
  });
});
