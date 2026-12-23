# Hosted AI backend (optional)

1. In this folder set `AI_BASE_URL`, `AI_MODEL` and `AI_ENABLED = "true"` in `wrangler.toml`.
2. `npx wrangler secret put AI_API_KEY`, then `npx wrangler deploy`.
3. In the GitHub repository add the variable `VITE_AI_ENDPOINT` with the Worker URL and redeploy the site.

Set a spending cap at your provider. Bind a KV namespace named `QUOTA` for a durable daily limit; without it the counter resets. Set `AI_ENABLED = "false"` to switch the service off.
