export interface TiltPack {
    id: string;
    name: string;
    emoji: string;
    words: string[];
}

export const TILT_PACKS: TiltPack[] = [
    {
        id: 'animals',
        name: 'Animals',
        emoji: '🐘',
        words: [
            'Elephant', 'Giraffe', 'Penguin', 'Kangaroo', 'Octopus', 'Peacock', 'Crocodile', 'Camel', 'Dolphin', 'Owl',
            'Squirrel', 'Tiger', 'Panda', 'Flamingo', 'Snail', 'Bat', 'Shark', 'Parrot', 'Frog', 'Zebra',
            'Jellyfish', 'Hedgehog', 'Goat', 'Butterfly', 'Lobster', 'Cheetah', 'Sloth', 'Mosquito', 'Swan', 'Gorilla',
        ],
    },
    {
        id: 'food',
        name: 'Food & drink',
        emoji: '🍕',
        words: [
            'Pizza', 'Ice cream', 'Popcorn', 'Pancakes', 'Sushi', 'Noodles', 'Watermelon', 'Chocolate', 'Burger', 'Coconut',
            'Lemonade', 'Cupcake', 'Spaghetti', 'Pineapple', 'Hot dog', 'Milkshake', 'Toast', 'Chilli', 'Honey', 'Cheese',
            'Tacos', 'Donut', 'Mango', 'Coffee', 'Sandwich', 'Garlic', 'Cookie', 'Omelette', 'French fries', 'Bubble tea',
        ],
    },
    {
        id: 'desi',
        name: 'Desi mix',
        emoji: '🛺',
        words: [
            'Biryani', 'Auto rickshaw', 'Cricket', 'Rangoli', 'Masala chai', 'Dosa', 'Samosa', 'Diwali', 'Holi', 'Mehendi',
            'Pani puri', 'Kabaddi', 'Saree', 'Filter coffee', 'Jalebi', 'Banana leaf', 'Pressure cooker', 'Mango pickle', 'Kite flying', 'Wedding band',
            'Idli', 'Train ticket', 'Kolam', 'Temple bell', 'Street food', 'Lassi', 'Monsoon', 'Tiffin box', 'Cycle rickshaw', 'Gulab jamun',
        ],
    },
    {
        id: 'actions',
        name: 'Actions',
        emoji: '🤸',
        words: [
            'Swimming', 'Sneezing', 'Brushing teeth', 'Skipping rope', 'Juggling', 'Yawning', 'Taking a selfie', 'Climbing', 'Dancing', 'Whistling',
            'Typing', 'Sleepwalking', 'Fishing', 'Knitting', 'Surfing', 'Boxing', 'Painting', 'Hiccups', 'Ironing clothes', 'Rowing a boat',
            'Riding a horse', 'Blowing bubbles', 'Bowling', 'Shaving', 'Meditating', 'Hula hoop', 'Skydiving', 'Tightrope walking', 'Tickling', 'Sweeping',
        ],
    },
    {
        id: 'things',
        name: 'Everyday things',
        emoji: '🧲',
        words: [
            'Umbrella', 'Toothbrush', 'Ladder', 'Mirror', 'Scissors', 'Pillow', 'Remote control', 'Candle', 'Backpack', 'Alarm clock',
            'Sunglasses', 'Balloon', 'Keyboard', 'Magnet', 'Bucket', 'Hammer', 'Wallet', 'Calendar', 'Teapot', 'Doorbell',
            'Headphones', 'Raincoat', 'Torch', 'Envelope', 'Paintbrush', 'Stapler', 'Hairdryer', 'Shopping cart', 'Map', 'Lipstick',
        ],
    },
    {
        id: 'jobs',
        name: 'Jobs',
        emoji: '👩‍🚒',
        words: [
            'Firefighter', 'Astronaut', 'Dentist', 'Chef', 'Pilot', 'Magician', 'Plumber', 'Teacher', 'Farmer', 'Detective',
            'Lifeguard', 'Photographer', 'Barber', 'Postman', 'Nurse', 'Judge', 'Mechanic', 'Waiter', 'Scientist', 'Clown',
            'Tailor', 'Referee', 'Librarian', 'Carpenter', 'Taxi driver', 'Zookeeper', 'News reader', 'Baker', 'Security guard', 'DJ',
        ],
    },
    {
        id: 'places',
        name: 'Places',
        emoji: '🏝️',
        words: [
            'Beach', 'Airport', 'Hospital', 'Library', 'Zoo', 'Desert', 'Volcano', 'Supermarket', 'Cinema', 'Castle',
            'Jungle', 'Railway station', 'Swimming pool', 'Space station', 'Museum', 'Farm', 'Waterfall', 'Gym', 'Igloo', 'Lighthouse',
            'Circus', 'Car park', 'Bakery', 'Island', 'Haunted house', 'Mountain', 'School', 'Restaurant', 'Cave', 'Theme park',
        ],
    },
    {
        id: 'sports',
        name: 'Sports & games',
        emoji: '🏸',
        words: [
            'Football', 'Badminton', 'Chess', 'Basketball', 'Tennis', 'Golf', 'Hide and seek', 'Skateboarding', 'Wrestling', 'Archery',
            'Table tennis', 'Carrom', 'Volleyball', 'Ice skating', 'Snakes and ladders', 'Marathon', 'Karate', 'Darts', 'Hockey', 'Cycling',
            'Musical chairs', 'Tug of war', 'Diving', 'Baseball', 'Gymnastics', 'Weightlifting', 'Kho kho', 'Pool', 'Surfing', 'Yoga',
        ],
    },
];
