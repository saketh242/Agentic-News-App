import json
import os
from datetime import datetime, timedelta
from typing import Optional

import requests


def search_news_articles(
    query: str,
    from_date: str = None,
    to_date: str = None,
    country: str = "us",
    language: str = "en",
    max_results: int = 5,
) -> str:
    """
    Search for news articles using the GNews API.

    This is a tool for finding news articles based on a keyword, from_date and to_date

    Args:
        query:
        This parameter is mandatory.
        This parameter allows you to specify your search keywords to find the news articles you are looking for.
        The keywords will be used to return the most relevant articles.
        It is possible to use logical operators with keywords, see the section on query syntax.
        Maximum 200 characters.

        The query must be URL-encoded.
        It is not possible to use special characters without putting quotes around them.
        Example:
        these are not valid: Hello!, Left - Right, Question?
        these are valid: 'Hello!', 'Left - Right', 'Question?'

        Keywords surrounded by quotation marks are used to search for articles with the exact same keyword sequence.
        For example the query: 'Apple iPhone' will return articles matching at least once this sequence of keywords.

        By default the space character acts as an AND operator, it is possible to replace the space character by AND to obtain the same result.
        For example the query: Apple Microsoft is equivalent to Apple AND Microsoft

        It is important to note that this operator has a higher precedence than the AND operator.
        For example the query: Apple OR Microsoft will return all articles matching the keyword Apple as well as all articles matching the keyword Microsoft

        Logical NOT Operator
        This operator allows you to remove from the results the articles corresponding to the specified keywords.
        To use it, you need to add NOT in front of each word or phrase surrounded by quotes.
        For example the query: Apple NOT iPhone will return all articles matching the keyword Apple but not the keyword iPhone

        Examples of Valid Queries:

        Microsoft Windows 10
        Apple OR Microsoft
        Apple AND NOT iPhone
        (Windows 7) AND (Windows 10)
        'Apple iPhone 13' AND NOT 'Apple iPhone 14'
        Intel AND (i7 OR i9)
        (Intel AND (i7 OR 'i9-14900K')) AND NOT AMD AND NOT 'i7-14700K'


        from_date: Start date/time in ISO 8601 format.
        This parameter allows you to filter the articles that have a publication date greater than or equal to the specified value. The date must comply with ISO 8601 format.
        For example: 2025-07-18T21:32:58.500Z

        to_date: End date/time in ISO 8601 format.
        This parameter allows you to filter the articles that have a publication date smaller than or equal to the specified value. The date must comply with ISO 8601 format.
        For example: 2025-07-18T21:32:58.500Z

        country:
        This parameter allows you to specify the country where the news articles returned by the API were published,
        the contents of the articles are not necessarily related to the specified country.
        You have to set as value the 2 letters code of the country you want to filter.
        supported countries,
        Name	Code
        Argentina	ar
        Australia	au
        Bangladesh	bd
        Brazil	br
        Canada	ca
        China	cn
        Colombia	co
        Egypt	eg
        France	fr
        Germany	de
        Greece	gr
        Hong Kong	hk
        India	in
        Indonesia	id
        Ireland	ie
        Israel	il
        Italy	it
        Japan	jp
        Malaysia	my
        Mexico	mx
        Netherlands	nl
        Norway	no
        Pakistan	pk
        Peru	pe
        Philippines	ph
        Portugal	pt
        Romania	ro
        Russia	ru
        Singapore	sg
        Spain	es
        Sweden	se
        Switzerland	ch
        Taiwan	tw
        Turkey	tr
        Ukraine	ua
        United Kingdom	gb
        United States	us

        language:
        This parameter allows you to specify the language of the news articles returned by the API.
        You have to set as value the 2 letters code of the language you want to filter.
        Supported languages,
        Name	Code
        Arabic	ar
        Bengali	bn
        Chinese	zh
        Dutch	nl
        English	en
        French	fr
        German	de
        Greek	el
        Hebrew	he
        Hindi	hi
        Indonesian	id
        Italian	it
        Japanese	ja
        Malayalam	ml
        Marathi	mr
        Norwegian	no
        Portuguese	pt
        Punjabi	pa
        Romanian	ro
        Russian	ru
        Spanish	es
        Swedish	sv
        Tamil	ta
        Telugu	te
        Turkish	tr
        Ukrainian	uk

    max_results:
      Number of articles to return.
      Maximum allowed by API is usually 100.

    Returns:
        A list of up to 5 news articles.

        Each article contains:
        - title
        - description
        - url
        - publishedAt
        - source
    """

    api_key = os.getenv("GNEWS_API_KEY")

    if not api_key:
        return json.dumps([{"error": "GNEWS_API_KEY environment variable not set"}])

    url = "https://gnews.io/api/v4/search"

    now = datetime.utcnow()
    if not to_date:
      to_date = datetime.utcnow().strftime("%Y-%m-%dT%H:%M:%SZ")

    if not from_date:
      from_date = (
        datetime.utcnow() - timedelta(days=365)
      ).strftime("%Y-%m-%dT%H:%M:%SZ")

    params = {
        "q": query,
        "from": from_date,
        "to": to_date,
        "lang": language,
        "country": country,
        "max": max_results,
        "sortby": "publishedAt",
        "apikey": api_key,
    }

    try:
        response = requests.get(url, params=params, timeout=15)
        response.raise_for_status()

        data = response.json()
        articles = data.get("articles", [])

        formatted_articles = []

        for article in articles:
            formatted_articles.append(
                {
                    "title": article.get("title"),
                    "description": article.get("description"),
                    "content": article.get("content"),
                    "url": article.get("url"),
                    "publishedAt": article.get("publishedAt"),
                    "source": article.get("source", {}).get("name"),
                }
            )

        return json.dumps(formatted_articles)

    except requests.exceptions.RequestException as e:
        return json.dumps([{"error": str(e)}])


def get_top_headlines(
    country: str = "us",
    category: Optional[str] = "general",
    language: str = "en",
    max_results: int = 5,
) -> str:
    """
    Get top headlines using the GNews Top Headlines API.

    This tool returns the latest trending news headlines.

    Args:
        country:
        This parameter allows you to specify the country where the news articles returned by the API were published,
        the contents of the articles are not necessarily related to the specified country.
        You have to set as value the 2 letters code of the country you want to filter.
        supported countries,
        Name	Code
        Argentina	ar
        Australia	au
        Bangladesh	bd
        Brazil	br
        Canada	ca
        China	cn
        Colombia	co
        Egypt	eg
        France	fr
        Germany	de
        Greece	gr
        Hong Kong	hk
        India	in
        Indonesia	id
        Ireland	ie
        Israel	il
        Italy	it
        Japan	jp
        Malaysia	my
        Mexico	mx
        Netherlands	nl
        Norway	no
        Pakistan	pk
        Peru	pe
        Philippines	ph
        Portugal	pt
        Romania	ro
        Russia	ru
        Singapore	sg
        Spain	es
        Sweden	se
        Switzerland	ch
        Taiwan	tw
        Turkey	tr
        Ukraine	ua
        United Kingdom	gb
        United States	us

        language:
        This parameter allows you to specify the language of the news articles returned by the API.
        You have to set as value the 2 letters code of the language you want to filter.
        Supported languages,
        Name	Code
        Arabic	ar
        Bengali	bn
        Chinese	zh
        Dutch	nl
        English	en
        French	fr
        German	de
        Greek	el
        Hebrew	he
        Hindi	hi
        Indonesian	id
        Italian	it
        Japanese	ja
        Malayalam	ml
        Marathi	mr
        Norwegian	no
        Portuguese	pt
        Punjabi	pa
        Romanian	ro
        Russian	ru
        Spanish	es
        Swedish	sv
        Tamil	ta
        Telugu	te
        Turkish	tr
        Ukrainian	uk

        category:
        Optional news category.

        Supported categories:
        - general
        - world
        - nation
        - business
        - technology
        - entertainment
        - sports
        - science
        - health

        max_results:
        Number of articles to return.
        Maximum allowed by API is usually 100.

    Returns:
        A list of news articles.

        Each article contains:
        - title
        - description
        - url
        - publishedAt
        - source
    """

    api_key = os.getenv("GNEWS_API_KEY")

    if not api_key:
        return json.dumps([{"error": "GNEWS_API_KEY environment variable not set"}])

    url = "https://gnews.io/api/v4/top-headlines"

    params = {
        "country": country,
        "lang": language,
        "max": max_results,
        "apikey": api_key,
    }

    # Add category only if provided
    if category:
        params["category"] = category

    try:
        response = requests.get(url, params=params, timeout=15)
        response.raise_for_status()

        data = response.json()
        articles = data.get("articles", [])

        formatted_articles = []

        for article in articles:
            formatted_articles.append(
                {
                    "title": article.get("title"),
                    "description": article.get("description"),
                    "content": article.get("content"),
                    "url": article.get("url"),
                    "publishedAt": article.get("publishedAt"),
                    "source": article.get("source", {}).get("name"),
                }
            )

        return json.dumps(formatted_articles)

    except requests.exceptions.RequestException as e:
        return json.dumps([{"error": str(e)}])
