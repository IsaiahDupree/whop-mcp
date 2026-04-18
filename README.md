# Whop MCP Server

**Model Context Protocol server for complete Whop API automation**

A production-ready MCP server with 118+ tools covering products, memberships, payments, courses, analytics, and more. Use with Claude Desktop, Claude Code, or any MCP client.

## Quick Start

### 1. Get Your API Key

Go to [app.whop.com/settings/developer](https://app.whop.com/settings/developer) and create an API key.

### 2. Configure

```bash
# Copy the environment template
cp .env.example .env

# Add your API key
echo "WHOP_API_KEY=apik_your_key_here" >> .env
```

### 3. Build & Run

```bash
npm install
npm run build
node dist/index.js
```

The server starts and listens on stdin/stdout for MCP protocol messages.

## Integration

### Claude Desktop

Add to `~/Library/Application Support/Claude/claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "whop": {
      "command": "node",
      "args": ["/path/to/whop-mcp/dist/index.js"],
      "env": { "WHOP_API_KEY": "apik_your_key_here" }
    }
  }
}
```

### Claude Code

Add to `~/.claude/settings.json`:

```json
{
  "mcpServers": {
    "whop": {
      "command": "node",
      "args": ["/path/to/whop-mcp/dist/index.js"],
      "env": { "WHOP_API_KEY": "apik_your_key_here" }
    }
  }
}
```

## Features

### ✓ Complete Whop API Coverage

- **Companies** — Get your company info (4 tools)
- **Products** — Create, list, update, delete communities (5 tools)
- **Plans** — Pricing tiers: one-time, renewal, trial (5 tools)
- **Memberships** — Manage user access: status, pause, cancel (8 tools)
- **Users** — List team members, check access levels (3 tools)
- **Payments** — Process, refund, track transactions (5 tools)
- **Courses** — Curriculum: courses, chapters, lessons, students (13 tools)
- **Forums** — Threaded discussions (5 tools)
- **Chat** — Real-time messaging & channels (8 tools)
- **Notifications** — Push notifications to members (1 tool)
- **Webhooks** — Event subscriptions & callbacks (5 tools)
- **Promo Codes** — Discounts & coupons (4 tools)
- **Analytics** — Metrics & time-series data (4 tools)
- **Invoices** — Billing & payment records (4 tools)
- **Reviews** — Product ratings & feedback (5 tools)
- **Experiences** — Chat, courses, forums, video, links (5 tools)
- **Affiliates** — Commission & partner management (5 tools)
- **Disputes** — Chargeback & fraud handling (4 tools)
- **Leads** — Email capture & signups (2 tools)
- **Entries** — Waitlist management (4 tools)
- **Transfers** — Fund transfers to members (3 tools)
- **Ads** — Advertising campaigns on Whop (12 tools)

**Total:** 118 tools

### ✓ Production Ready

- Full TypeScript with strict mode
- Comprehensive error handling
- Automatic retry with exponential backoff
- Rate limit handling
- Request timeouts
- 133+ passing tests
- Zero external dependencies (except @modelcontextprotocol/sdk, zod, @supabase/supabase-js)

## Development

### Build

```bash
npm run build
```

### Test

```bash
# Run all tests
npm test

# Watch mode
npm test:watch

# Coverage
npm test:coverage
```

### Lint & Type Check

```bash
npm run typecheck
```

## API Reference

Full API documentation is available in [DOCS.md](DOCS.md).

### Example: Create a Community

```bash
export WHOP_API_KEY=apik_your_key_here
node dist/index.js << 'EOF'
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "resources/list",
  "params": {}
}
EOF
```

## Architecture

```
src/
├── index.ts          — MCP server entry, tool registry, request handlers
├── client.ts         — Whop API client with retry/rate limit logic
├── types.ts          — Zod schemas for all tool inputs
├── errors.ts         — Typed error classes
└── tools/            — Tool implementations by category
    ├── products.ts
    ├── memberships.ts
    ├── payments.ts
    ├── courses.ts
    └── ... (18 total)

tests/
├── client.test.ts    — HTTP client tests
├── errors.test.ts    — Error handling tests
├── tools.test.ts     — Product/member/payment tool tests
└── tools-extended.test.ts  — Extended API coverage
```

## Error Handling

The server provides structured error messages for common scenarios:

- **Auth Errors** — Invalid or missing API key
- **Forbidden** — Insufficient permissions
- **Not Found** — Resource doesn't exist
- **Validation** — Invalid input parameters
- **Rate Limited** — Retry-After handling
- **Network** — Timeout & connection errors

See `src/errors.ts` for detailed error types.

## Configuration

### Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `WHOP_API_KEY` | yes | — | Your Whop API key |
| `WHOP_API_BASE_URL` | no | https://api.whop.com/api/v2 | API endpoint override |

### Request Defaults

| Setting | Default | Description |
|---------|---------|-------------|
| Max retries | 3 | Retry limit on 5xx & rate limits |
| Retry delay | 1000ms | Initial exponential backoff |
| Request timeout | 30000ms | HTTP timeout per request |

## Testing

All tools are covered by integration tests using mocked HTTP responses. To run tests:

```bash
npm test
npm test:coverage
```

Test coverage includes:
- Client initialization & auth
- Request retry logic
- Rate limit handling
- Timeout handling
- All tool schemas & handlers
- Error cases (400, 403, 404, 429, 500, network errors)

## Limitations

- **Read-only** — No webhook signature verification (for now)
- **Polling only** — Webhooks not actually triggered in this MCP (set up in Whop dashboard)
- **No database** — All data is transient; no local state persisted

## Support

- **Whop Docs:** https://docs.whop.com/
- **Whop Developer Portal:** https://app.whop.com/settings/developer
- **API Reference:** See [DOCS.md](DOCS.md)

## License

MIT
