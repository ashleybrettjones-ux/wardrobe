# Wardrobe

Ash's phone-first stylist: outfits for today's Manchester weather from what he owns, rendered on him; a looks log that learns from feedback; gap analysis and "should I buy this?" for any product link.

- Styling: Claude (`CLAUDE_MODEL`, default `claude-opus-5-5`)
- Images of Ash wearing things: OpenAI GPT Image (`OPENAI_IMAGE_MODEL`, default `gpt-image-2.6-sunburst`)
- Storage: Vercel Blob (JSON + images under a secret `STORE_KEY` prefix)
- Weather: Open-Meteo (no key)

## Environment variables

| Name | What |
|---|---|
| `ANTHROPIC_API_KEY` | Anthropic key |
| `OPENAI_API_KEY` | OpenAI key |
| `APP_PASSCODE` | Passcode to open the app |
| `STORE_KEY` | Long random string; never change after import |
| `BLOB_READ_WRITE_TOKEN` | Added automatically when a Blob store is connected |
| `OPENAI_IMAGE_QUALITY` | Optional: low / medium (default) / high |
