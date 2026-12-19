import asyncio
import sys
from pathlib import Path

from dotenv import load_dotenv
from langchain.agents import create_agent
from langchain.mcp import MCPAdapter
from langchain_core.messages import HumanMessage
from langchain_openai import ChatOpenAI

load_dotenv()

math_server = Path(__file__).resolve().parent / "servers" / "math_server.py"


async def main():
    servers = {
        "mcpServers": {
            "math": {
                "transport": "stdio",
                "command": sys.executable,
                "args": [str(math_server)],
            },
            "weather": {
                "transport": "sse",
                "url": "http://127.0.0.1:8000/sse",
            },
        }
    }
    async with MCPAdapter(servers) as client:
        tools = await client.list_tools()
        print("Loaded tools:", [tool.name for tool in tools])
        llm = ChatOpenAI(model="gpt-6-luna", use_responses_api=True)
        agent = create_agent(llm, tools)
        result = await agent.ainvoke(
            {"messages": [HumanMessage(content="What is the weather in San Francisco?")]}
        )
        print(result["messages"][-1].content)


if __name__ == "__main__":
    asyncio.run(main())
