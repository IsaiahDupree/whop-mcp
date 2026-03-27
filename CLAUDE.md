# Whop MCP Server

## Setup

```bash
npm install && npm run build
```

Set `WHOP_API_KEY` from https://app.whop.com/developer → API Keys.

## Claude Desktop config

Add to `~/Library/Application Support/Claude/claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "whop": {
      "command": "node",
      "args": ["/Users/isaiahdupree/Documents/Software/whop/dist/index.js"],
      "env": { "WHOP_API_KEY": "your_key_here" }
    }
  }
}
```

## Claude Code config (`~/.claude/settings.json`)

```json
{
  "mcpServers": {
    "whop": {
      "command": "node",
      "args": ["/Users/isaiahdupree/Documents/Software/whop/dist/index.js"],
      "env": { "WHOP_API_KEY": "your_key_here" }
    }
  }
}
```

## Tools (55 total)

| Category | Tools |
|----------|-------|
| Memberships | list, get, update, cancel, uncancel, pause, resume, add_free_days |
| Products | list, get, create, update, delete |
| Plans | list, get, create, update, delete |
| Payments | list, get, refund, retry, void |
| Users | list, get, check_access |
| Messaging | list_messages, send_message, update_message, delete_message, list_channels, get_channel, send_dm, send_notification |
| Webhooks | list, get, create, update, delete |
| Promo Codes | list, get, create, delete |
| Stats | describe, metric, raw, sql |
| Forums | list_forums, list_posts, get_post, create_post, update_post |
| Affiliates | list, get, create, archive, unarchive |

## API Reference

- Base URL: `https://api.whop.com/api/v5`
- Docs: https://docs.whop.com/
- Auth: Bearer token in Authorization header
- Whop's own MCP: `https://mcp.whop.com/mcp` (limited)
