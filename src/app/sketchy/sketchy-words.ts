export interface SketchTopic {
    id: string;
    name: string;
    emoji: string;
    words: string[];
}

/** Things that are fun to draw one line at a time. */
export const SKETCH_TOPICS: SketchTopic[] = [
    { id: 'animals', name: 'Animals', emoji: '🦒', words: ['Giraffe', 'Snail', 'Elephant', 'Octopus', 'Rabbit', 'Spider', 'Fish', 'Turtle', 'Peacock', 'Snake', 'Owl', 'Crab', 'Pig', 'Butterfly', 'Duck'] },
    { id: 'food', name: 'Food', emoji: '🍔', words: ['Pizza', 'Banana', 'Ice cream cone', 'Burger', 'Dosa', 'Cupcake', 'Watermelon', 'Pineapple', 'Noodles', 'Egg', 'Carrot', 'Cherry', 'Donut', 'Sandwich', 'Lollipop'] },
    { id: 'objects', name: 'Things at home', emoji: '🪑', words: ['Chair', 'Umbrella', 'Glasses', 'Teapot', 'Lamp', 'Scissors', 'Key', 'Clock', 'Bed', 'Bucket', 'Toothbrush', 'Ladder', 'Candle', 'Television', 'Fan'] },
    { id: 'places', name: 'Places', emoji: '🏰', words: ['Castle', 'Beach', 'Mountain', 'Island', 'Lighthouse', 'Temple', 'Bridge', 'Tent', 'Volcano', 'Farm', 'Igloo', 'Pyramid', 'Waterfall', 'Train station', 'Park'] },
    { id: 'transport', name: 'Getting around', emoji: '🚲', words: ['Bicycle', 'Rocket', 'Auto rickshaw', 'Helicopter', 'Sailboat', 'Train', 'Bus', 'Hot air balloon', 'Submarine', 'Skateboard', 'Tractor', 'Aeroplane', 'Scooter', 'Truck', 'Canoe'] },
    { id: 'nature', name: 'Nature & weather', emoji: '🌈', words: ['Rainbow', 'Tree', 'Sun', 'Cloud', 'Flower', 'Cactus', 'Moon', 'Lightning', 'Snowman', 'Leaf', 'Mushroom', 'Star', 'Tornado', 'Palm tree', 'Wave'] },
    { id: 'people', name: 'People & jobs', emoji: '👩‍🍳', words: ['Chef', 'Pirate', 'Astronaut', 'King', 'Clown', 'Doctor', 'Superhero', 'Ghost', 'Robot', 'Wizard', 'Cricketer', 'Mermaid', 'Farmer', 'Ninja', 'Bride'] },
];

export const PLAYER_INKS = [
    '#d62839', '#1d4ed8', '#15803d', '#9333ea', '#ea580c', '#0e7490',
    '#be185d', '#854d0e', '#4338ca', '#047857', '#b45309', '#334155',
];
