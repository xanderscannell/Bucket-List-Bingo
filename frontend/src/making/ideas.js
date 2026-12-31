// For when you're stuck filling in a card
export const IDEAS = [
    'Visit a new country', 'Run a 5k', 'Try surfing', 'Write in a journal for 30 days', 'Go on a road trip',
    'Take a cooking class', 'Volunteer at an animal shelter', 'Watch the sunrise', 'Plant a garden', 'Read 12 books',
    'Camp under the stars', 'Take a dance class', 'Spend a day in a museum', 'Finish a 1,000 piece puzzle',
    'Hike a mountain', 'See a live concert', 'Make something from scratch', 'Learn five songs on an instrument',
    'Swim in a lake', 'Bake bread', 'Sleep in a tent in the backyard', 'Learn to juggle', 'Write a letter to an old friend',
    'Cook a dish from every continent', 'Ride a horse', 'Go a week without social media', 'Visit three national parks',
    'Learn to say hello in ten languages', 'Fix something broken', 'Go ice skating', 'Paint a portrait',
    'Host a dinner party', 'Watch a meteor shower', 'Try a food I think I hate', 'Fly a kite', 'Beat Grandma at cards',
    'Build a birdhouse', 'Go fishing', 'Take a train somewhere new', 'Learn a magic trick', 'Donate blood',
    'See a play', 'Make homemade pasta', 'Bike 20 miles in a day', 'Pick apples', 'Go to a drive-in movie',
    'Take a photo every day for a month', 'Learn a family recipe', 'Jump in the ocean', 'Finish a sketchbook',
    'Go bowling and break 100', 'Grow something I can eat', 'Sing karaoke', 'Spend a whole day offline',
    'Make a new friend', 'Try rock climbing', 'Visit the town I was born in', 'Stay up all night', 'Knit a scarf',
    'Go to a county fair', 'Plan a surprise for someone', 'Learn to drive stick', 'Win a board game tournament',
    'Kayak down a river', 'Do ten pull-ups', 'Hold a handstand', 'Have a snowball fight', 'Clean out the garage'
];

// One that isn't on the card yet
export function pickIdea(taken, random = Math.random) {
    const free = IDEAS.filter(idea => !taken.includes(idea));
    return free[Math.floor(random() * free.length)];
}
