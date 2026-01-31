# **Discussione Project Outline**

# **Executive Summary**

#### **Overview:**

Discussione is an interactive web platform designed to gamify debates over trivial topics. The platform allows users to join chat rooms and engage in light-hearted arguments, with the added twist of AI moderation and an Elo-based matchmaking system. Participants are rated based on their performance in discussions, which are gamified through badges and feedback. The AI oversees the discussion, determines the winner if needed, and provides reasoning behind its decision.

#### **Key Features:**

1. Chat Room Creation: Users can create chat rooms with topics of their choice, reroll for random topics from participants, or select from preset options.  
2. AI Moderation & Badges: The AI evaluates the quality of discussions, awarding badges such as "cooking\!" for strong arguments and humorous ones like "burnt..." for weaker points. Additional badges like "This guy's making stuff up (╯°□°)╯︵ ┻━┻" and "slow ;-;" are given when participants share misinformation or lack substance.  
3. Elo-Based Matchmaking: Players are matched using an Elo-based system, which rates participants based on their performance in discussions. The rating system tracks progress and ensures balanced matchups.  
4. Winning & Conceding: Either participant can concede a discussion, or the AI will determine the winner and explain why based on the flow and quality of the arguments presented.

#### **Technologies Used:**

- Hosting: Vercel  
- Frontend Framework: [Next.js](http://Next.js)  
- Database Management: Supabase

#### **Target Audience:**

Discussione targets users who enjoy fun, competitive debates over light-hearted topics. The platform is designed for people who like to engage in playful arguments, with a rating system that encourages improvement over time.

# 

# **Functional Requirements**

**User Authentication and Management**:

* Users shall be able to register and log in using their email and password.  
* Users shall be required to verify their email during registration.  
* Users shall be able to log out of their account at any time.  
* Users shall be able to reset their password if forgotten.  
* Users shall be able to create and manage their profile pages, including updating their username and email.  
* Users shall be able to view their Elo rating and badges earned.

**Game Management**:

* Users shall be able to create a game room with a topic of their choice.  
* Users shall be able to reroll the topic to randomly select from participants' ideas or from preset topics.  
* Users shall be able to join a game room created by others.  
* Users shall be able to start, participate in, and complete a game discussion in the chat room.  
* Users shall be able to concede a game if they choose.  
* The AI shall determine the winner if no player concedes, providing reasoning for the decision.

**AI Moderation and Badges**:

* The AI shall evaluate the quality of the user’s arguments during a discussion.  
* Users shall receive badges from the AI based on the quality of their arguments, such as "Cooking\!" for good points and "Burnt..." for weaker points.  
* Users shall receive additional badges like "This guy's making stuff up (╯°□°)╯︵ ┻━┻" and "Slow ;-;" for misinformation or lack of substance in their arguments.  
* Users shall be able to view a history of badges earned during games.

**Matchmaking**:

* Users shall be matched with other players based on Elo ratings.  
* The Elo rating shall be updated after each game based on the result.  
* Users shall be able to see their Elo rating and track their progress over time.

**Game State Management**:

* The game status (waiting, playing, completed) shall be updated in real-time.  
* Completed games shall be archived for later viewing or analysis.  
* Users shall be able to view a list of current and past games, including the winner and badges earned.

**Notifications and Communication**:

* Users shall be notified when they are matched with an opponent or when a game has started.  
* Users shall receive notifications when they earn new badges.  
* Users shall be able to chat in real-time with their opponent during the game.

**Administrator Management**:

* Administrators shall be able to manage user accounts (e.g., ban or remove inappropriate users).  
* Administrators shall be able to review games and manage reported issues or inappropriate behavior.  
* Administrators shall have access to user statistics, including Elo ratings and badge histories.

# **Non-Functional Requirements**

**Performance and Scalability**:

* The application shall be developed and deployed using cloud services, as agreed by the team.  
* The application shall be optimized to handle up to **100 concurrent users**.  
* The AI’s decision-making process shall be performed with minimal latency to ensure a smooth user experience.  
* Real-time updates (e.g., game status, badges, notifications) shall be delivered without significant delay.

**Compatibility**:

* The application shall be optimized for the latest versions of desktop browsers, including Chrome, Firefox, and Safari.  
* The application shall be responsive and render correctly on mobile devices (no native mobile app required).  
* Users shall be able to access and participate in games on both desktop and mobile platforms.

**Security**:

* All user data (including passwords) shall be securely stored using encryption or hashing techniques.  
* User passwords shall never be stored in plaintext.  
* The application shall follow best practices for secure authentication (e.g., password strength requirements, session management).  
* Communication between the client and server shall be encrypted using HTTPS.  
* Only authenticated users shall be able to create or join games, ensuring privacy and preventing unauthorized access.

**Usability and User Experience**:

* The application shall be easy to navigate and intuitive for users of all experience levels.  
* Users shall have clear instructions on how to play the game and earn badges.  
* The application’s UI shall be aesthetically pleasing, modern, and consistent across pages.  
* The application shall feature an easily accessible help section or FAQ.

**Maintenance and Code Quality**:

* The application shall be developed using modern software engineering processes and tools, including version control and continuous integration.  
* The codebase shall be clean, well-documented, and easy to maintain.  
* The application shall follow established architecture patterns for scalability and maintainability.  
* The repository and code shall be accessible for inspection and review by team members and external stakeholders.

**Data Storage and Privacy**:

* All critical user and game data shall be stored in a secure database, with access limited to authorized users and administrators.  
* User data privacy shall be protected, and no personal data shall be shared with third parties without user consent.  
* Data related to Elo ratings and badges shall be updated and stored in real-time.

**Analytics and Monitoring**:

* Google Analytics shall be integrated to track user activity, including the number of games played, badges earned, and user progression.  
* Admins shall have access to usage analytics and be able to monitor game statistics.

**Legal and Compliance**:

* The application shall comply with all relevant privacy laws, including data protection regulations like GDPR (if applicable).  
* The application shall be for demonstration purposes and clearly state “For Demonstration Only” at the top of every page to avoid confusion with a real product.

**Media and Content**:

* Badge images shall be stored using URLs and not directly in the database.  
* The media formats used for images (e.g., badge images) shall be standard, optimized for web performance (e.g., JPG, PNG).

# 

# **Wireframe**

# **Main Data Items and Entities**

#### **1\. Users Table**

Stores user information.

* **id** (Primary Key): Unique identifier for each user.  
* **username**: User’s chosen display name.  
* **email**: User’s email address (for registration, notifications, etc.).  
* **password\_hash**: A hashed password for security.  
* **created\_at**: Timestamp when the user was created.  
* **updated\_at**: Timestamp of the last profile update.  
* **is\_admin**: Boolean flag to indicate if the user is an admin (can be handled by a `roles` table for scalability if needed).

#### **2\. Badges Table**

Defines the badges available in the system.

* **id** (Primary Key): Unique identifier for each badge.  
* **name**: The name of the badge (e.g., "Cooking\!", "Burnt...").  
* **image\_url**: The URL or path to the image representing the badge. (Storing URLs or paths is more efficient than storing large images directly in the database).

#### **3\. User\_Badges Table (Join Table)**

Links users to the badges they've earned and tracks how many times they earned each badge.

* **id** (Primary Key): Unique identifier for each entry.  
* **user\_id** (Foreign Key to Users): References the user.  
* **badge\_id** (Foreign Key to Badges): References the badge.  
* **count**: The number of times the user has earned this badge.

#### **4\. Games Table**

Stores information about each game.

* **id** (Primary Key): Unique identifier for each game.  
* **status**: The current status of the game (e.g., 'waiting', 'playing', 'completed').  
* **created\_at**: Timestamp when the game was created.  
* **updated\_at**: Timestamp when the game was last updated.  
* **winner\_id** (Foreign Key to Users): References the user who won the game.

#### **5\. Game\_Participants Table (Join Table)**

Tracks the players in each game and their win status.

* **id** (Primary Key): Unique identifier for each entry.  
* **game\_id** (Foreign Key to Games): References the game.  
* **user\_id** (Foreign Key to Users): References the user.  
* **is\_winner**: Boolean flag to indicate if this player won the game.

#### **6\. Game\_Badge\_Participants Table (Join Table)**

Tracks which badges were awarded to each player during a game, including the count of how many badges were earned per game.

* **id** (Primary Key): Unique identifier for each entry.  
* **game\_id** (Foreign Key to Games): References the game.  
* **user\_id** (Foreign Key to Users): References the player.  
* **badge\_id** (Foreign Key to Badges): References the badge.  
* **count**: Number of times the badge was earned during this specific game.

#### **7\. Elo\_Ratings Table (Optional for Elo System)**

Tracks Elo ratings for each user.

* **id** (Primary Key): Unique identifier for each rating entry.  
* **user\_id** (Foreign Key to Users): References the user.  
* **elo\_rating**: The current Elo rating of the user.  
* **last\_updated**: Timestamp when the rating was last updated.

