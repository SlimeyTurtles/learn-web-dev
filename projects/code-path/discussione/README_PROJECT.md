# Discussione - Gamified Debate Platform

🚧 **For Demonstration Only** - This is not a production application

Discussione is an interactive web platform designed to gamify debates over trivial topics. Users can join chat rooms, engage in light-hearted arguments with AI moderation, and earn badges through an Elo-based matchmaking system.

## Features

- **User Authentication**: Email/password registration and login with Supabase Auth
- **Real-time Debates**: Join or create debate rooms with live chat functionality
- **AI Moderation**: Automated badge awarding based on argument quality
- **Elo Rating System**: Competitive rating system with rank progression
- **Badge System**: Earn fun badges like "Cooking!", "Burnt...", and "Making stuff up"
- **Admin Panel**: Administrative tools for managing users and games
- **Responsive Design**: Works on desktop and mobile devices

## Tech Stack

- **Frontend**: Next.js 15, React 19, Tailwind CSS 4, Framer Motion
- **UI Components**: Shadcn/UI, Lucide React icons
- **Backend**: Supabase (Database, Auth, Real-time subscriptions)
- **Hosting**: Designed for Vercel deployment

## Quick Start

### Prerequisites

- Node.js 18+
- A Supabase account and project

### Installation

1. Install dependencies
```bash
npm install
```

2. Set up Supabase
   - Create a new Supabase project
   - Run the SQL schema from `database-schema.sql` in the Supabase SQL editor
   - Get your project URL and anon key

3. Configure environment variables
Edit `.env.local`:
```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

4. Run the development server
```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser

## Database Setup

The application requires several database tables. Run the SQL from `database-schema.sql` in your Supabase project to create:

- **profiles**: User profiles with Elo ratings
- **badges**: Available badges in the system
- **user_badges**: User badge counts
- **games**: Debate game records
- **game_participants**: Players in each game
- **game_messages**: Real-time chat messages
- **game_badge_awards**: Badges earned per game

## Usage

### For Regular Users

1. **Sign Up**: Create an account with email/password
2. **Create or Join**: Start a new debate or join an existing room
3. **Debate**: Engage in real-time chat discussions
4. **Earn Badges**: Get badges for argument quality (AI evaluated)
5. **Climb Rankings**: Improve your Elo rating by winning debates
6. **View Profile**: Check your stats, badges, and game history

### For Administrators

Admin users can access the admin panel to:
- View platform statistics
- Monitor user activity
- Manage games and users
- Review system health

To make a user an admin, update their `is_admin` field to `true` in the profiles table.

## Game Flow

1. **Room Creation**: Users create rooms with custom or random topics
2. **Matchmaking**: Other users can join available rooms
3. **Real-time Chat**: Players debate in real-time chat
4. **AI Evaluation**: Messages are analyzed for badge awarding
5. **Game Completion**: Players can concede or play until determined winner
6. **Rating Update**: Elo ratings are updated based on results

## Badge System

The AI awards badges based on message analysis:

- **"Cooking!"**: Well-researched, evidence-based arguments
- **"Burnt..."**: Weak or poorly constructed arguments
- **"Making stuff up"**: Suspicious or unsubstantiated claims
- **"Slow ;-;"**: Taking too long to respond
- **"Quick Wit"**: Fast, substantial responses
- **"Debate Master"**: Multiple wins achievement

## Elo Rating System

- Starting rating: 1200
- Ratings adjust based on opponent strength
- Ranks: Beginner → Intermediate → Advanced → Expert → Master → Grandmaster
- Minimum rating: 800

## Deployment

The app is configured for Vercel deployment:

1. Connect your GitHub repository to Vercel
2. Add environment variables in Vercel dashboard
3. Deploy automatically on push to main branch

## Development

### Available Scripts

- `npm run dev`: Start development server
- `npm run build`: Build for production
- `npm run start`: Start production server
- `npm run lint`: Run ESLint

### Project Structure

```
src/
├── app/                 # Next.js app router pages
│   ├── auth/           # Authentication pages
│   ├── games/          # Game-related pages
│   ├── admin/          # Admin panel
│   └── profile/        # User profile
├── components/         # React components
│   └── ui/            # Shadcn UI components
├── contexts/          # React contexts
├── lib/               # Utility functions
│   ├── supabase.js    # Supabase client
│   ├── elo.js         # Elo rating calculations
│   └── badges.js      # Badge awarding logic
└── styles/            # CSS files
```

## Contributing

This is a demonstration project. Feel free to fork and modify for your own use.

## License

MIT License - see LICENSE file for details.

## Disclaimer

This application is for demonstration purposes only and should not be used as a production application without proper security review and testing.
