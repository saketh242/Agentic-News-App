import os
from pathlib import Path

from dotenv import load_dotenv

_ENV_PATH = Path(__file__).resolve().parent.parent / ".env"
load_dotenv(_ENV_PATH, override=True)

_manager = None


def _build_manager():
    import autogen
    from autogen import register_function

    from tools.tools import get_top_headlines, search_news_articles

    from datetime import datetime

    today = datetime.now()

    if not os.getenv("OPENAI_API_KEY"):
        raise RuntimeError("OPENAI_API_KEY is not set. Add it to your .env file.")

    llm_config = {
        "config_list": [
            {
                "model": "gpt-4o",
                "api_key": os.getenv("OPENAI_API_KEY"),
            }
        ],
        "temperature": 0,
    }

    user_proxy = autogen.UserProxyAgent(
        name="User",
        human_input_mode="NEVER",
        code_execution_config=False,
    )

    news_reporter = autogen.AssistantAgent(
        name="Reporter",
        llm_config=llm_config,
        system_message=f"""
    You are a news reporter with two tools, todays date is {today}
    You find news using the right tool, based on the user query,
    If the user asks news on something specific like a keyword then you use the search_news_articles function,
    Else if the user asks top or trending news or any category then you use the get_top_headlines function,
    call either of functions only once
    the user can ask trending news on only these categories
    - general
    - world
    - nation
    - business
    - technology
    - entertainment
    - sports
    - science
    - health

    IMPORTANT:
    Always use the tool when answering, do not make up your own information.
    If there is an error or if you did not find any information, tell the user.

    Do not use your own knowledge always call the tool
    """,
    )

    news_reader = autogen.AssistantAgent(
        name="Reader",
        llm_config=llm_config,
        system_message="""
      You are a news reader, you should read the news found by the previous agent and return in a human understandable form,
      try to return the news in the same language the news is given to you, also say what is the news source after each news.
      Do not put any urls in your response, you response should look like a news headlines show
      IMPORTANT:
      Do not make up any information, always speak based upon the previous agents response, if no language is provided in the user query return the news in english!
    """,
    )

    register_function(
        search_news_articles,
        caller=news_reporter,
        executor=user_proxy,
        description="Search for news articles by keyword and date range",
    )

    register_function(
        get_top_headlines,
        caller=news_reporter,
        executor=user_proxy,
        description="Get top trending headlines",
    )

    group_chat = autogen.GroupChat(
        agents=[user_proxy, news_reporter, news_reader],
        messages=[],
        max_round=10,
        speaker_selection_method="auto",
    )

    manager = autogen.GroupChatManager(
        groupchat=group_chat,
        llm_config=llm_config,
    )

    return user_proxy, group_chat, news_reporter, news_reader, manager


def get_final_response(message: str) -> str:
    """Run the agent group chat and return only the Reader's final message."""
    global _manager

    user_proxy, group_chat, news_reporter, news_reader, manager = _build_manager()
    _manager = manager

    group_chat.messages.clear()
    user_proxy.reset()
    news_reporter.reset()
    news_reader.reset()

    result = user_proxy.initiate_chat(manager, message=message, clear_history=True)

    chat_history = getattr(result, "chat_history", None) or group_chat.messages

    for msg in reversed(chat_history):
        if msg.get("name") == "Reader":
            return msg.get("content", "")

    for msg in reversed(chat_history):
        if msg.get("role") == "assistant" and msg.get("name") == "Reader":
            return msg.get("content", "")

    return "Sorry, I could not generate a news briefing. Please try again."
