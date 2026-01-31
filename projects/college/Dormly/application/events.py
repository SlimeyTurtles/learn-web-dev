import requests
from bs4 import BeautifulSoup
from data.events import fake_events

def sfsu_events():

    url = "https://activities.sfsu.edu/events-happening-campus"

    response = requests.get(url)
    soup = BeautifulSoup(response.text, "html.parser")

    event_cards = soup.select(".pl-component--card.card-vertical")
    sfsu_events = []

    for card in event_cards:
        title_tag = card.find("h2", class_="card-title")
        desc_tag = card.find("div", class_="field--name-field-p-formatted-content")
        img_tag = card.find("img", class_="img-responsive")
        info = card.find("a", class_="btn")

        title = title_tag.get_text(strip=True) if title_tag else "No Title"
        description = desc_tag.get_text(strip=True) if desc_tag else "No Description"

        img_url = "https://activities.sfsu.edu" + img_tag["src"] if img_tag else "No Image"
        info_link = info["href"] if info else "No Link"

        sfsu_events.append({
            "title": title,
            "description": description,
            "img_url": img_url,
            "info_link": info_link
        })

    sfsu_events.extend(fake_events)

    return sfsu_events

if __name__ == '__main__':
    events = sfsu_events()

    for event in events:
        print("Title:", event["title"])
        print("Description:", event["description"])
        print("Info Link:", event["info_link"])
        print("Image URL:", event["img_url"])
        print("-" * 40)
