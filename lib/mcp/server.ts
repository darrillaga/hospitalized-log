import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { McpContext } from "./types";
import { patientTools } from "./tools/patient";
import { noteTools } from "./tools/notes";
import { roundTools } from "./tools/rounds";
import { healthTools } from "./tools/health";
import { questionTools } from "./tools/questions";

// Combine all tools
const allTools = [
  ...patientTools,
  ...noteTools,
  ...roundTools,
  ...healthTools,
  ...questionTools,
];

// Create MCP server
export function createMcpServer() {
  const server = new McpServer({
    name: "hospital-care-coordinator",
    version: "1.0.0",
  });

  // Register all tools using the shape-based registration
  for (const tool of allTools) {
    server.tool(
      tool.name,
      tool.description,
      tool.inputSchema.shape,
      async (args: Record<string, unknown>) => {
        // In a real implementation, context would come from authenticated session
        const context: McpContext = {
          userId: (args._userId as string) || "",
          patientId: (args.patientId as string) || undefined,
        };

        // Remove internal fields before passing to handler
        const cleanArgs = { ...args };
        delete cleanArgs._userId;

        try {
          const result = await tool.handler(cleanArgs as never, context);
          return {
            content: [
              {
                type: "text" as const,
                text: JSON.stringify(result, null, 2),
              },
            ],
          };
        } catch (error) {
          return {
            content: [
              {
                type: "text" as const,
                text: JSON.stringify({
                  success: false,
                  error: error instanceof Error ? error.message : "Unknown error",
                }),
              },
            ],
            isError: true,
          };
        }
      }
    );
  }

  return server;
}

// Main entry point for CLI usage
async function main() {
  const server = createMcpServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Hospital Care MCP Server running on stdio");
}

// Only run if this is the main module
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}
