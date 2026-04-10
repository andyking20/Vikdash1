const openRouterKey = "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";

const modelsToTest = [
  'arcee-ai/trinity-large-preview:free',
  'google/gemma-4-26b-a4b-it:free',
  'google/gemma-4-31b-it:free',
  'nvidia/nemotron-3-super-120b-a12b:free',
  'openrouter/free',
  'qwen/qwen3-next-80b-a3b-instruct:free',
  'openai/gpt-oss-120b:free',
  'meta-llama/llama-3.3-70b-instruct:free'
];

async function testModels() {
  for (const model of modelsToTest) {
    try {
      const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${openRouterKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: model,
          messages: [{ role: "user", content: "Say 'hello'" }]
        })
      });
      const data = await res.json();
      if (res.ok && data.choices && data.choices[0] && data.choices[0].message) {
        console.log(`✅ ${model} works: ${data.choices[0].message.content}`);
      } else {
        console.log(`❌ ${model} failed: ${data.error ? JSON.stringify(data.error) : 'Unknown error'}`);
      }
    } catch (e) {
      console.log(`❌ ${model} error: ${e.message}`);
    }
  }
}

testModels();
