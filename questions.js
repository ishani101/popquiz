// Question bank. `answer` is the index (0-3) of the correct option.
// Add your own questions in the same format. Options are shuffled when the quiz starts.
const CATEGORIES = [
  { id: 'general', name: 'General', icon: 'i-globe', color: 'var(--b)' },
  { id: 'science', name: 'Science', icon: 'i-flask', color: 'var(--c)' },
  { id: 'javascript', name: 'JavaScript', icon: 'i-code', color: 'var(--a)' },
  { id: 'india', name: 'India', icon: 'i-flag', color: 'var(--d)' }
];

const QUESTIONS = {
  general: [
    { q: 'What is the fastest land animal in the world?', options: ['Turtle', 'Cheetah', 'Rabbit', 'Leopard'], answer: 1 },
    { q: 'Which planet is known as the Red Planet?', options: ['Venus', 'Mars', 'Jupiter', 'Saturn'], answer: 1 },
    { q: 'How many continents are there on Earth?', options: ['5', '6', '7', '8'], answer: 2 },
    { q: 'Which is the largest ocean in the world?', options: ['Atlantic Ocean', 'Indian Ocean', 'Arctic Ocean', 'Pacific Ocean'], answer: 3 },
    { q: 'How many days are there in a leap year?', options: ['364', '365', '366', '367'], answer: 2 },
    { q: 'Which is the tallest mountain above sea level?', options: ['K2', 'Mount Everest', 'Kangchenjunga', 'Mont Blanc'], answer: 1 },
    { q: 'What is the hardest natural substance?', options: ['Iron', 'Quartz', 'Diamond', 'Granite'], answer: 2 },
    { q: "Which animal is called the 'Ship of the Desert'?", options: ['Horse', 'Camel', 'Elephant', 'Donkey'], answer: 1 },
    { q: 'How many colours are there in a rainbow?', options: ['5', '6', '7', '8'], answer: 2 },
    { q: 'Which country gifted the Statue of Liberty to the USA?', options: ['France', 'England', 'Spain', 'Italy'], answer: 0 },
    { q: 'What is the capital of Japan?', options: ['Kyoto', 'Osaka', 'Seoul', 'Tokyo'], answer: 3 },
    { q: 'How many sides does a hexagon have?', options: ['5', '6', '7', '8'], answer: 1 },
    { q: 'Which gas do plants take in for photosynthesis?', options: ['Oxygen', 'Nitrogen', 'Carbon dioxide', 'Hydrogen'], answer: 2 }
  ],
  science: [
    { q: 'What is the chemical symbol for gold?', options: ['Go', 'Gd', 'Au', 'Ag'], answer: 2 },
    { q: 'At sea level, water boils at what temperature?', options: ['90 °C', '100 °C', '110 °C', '120 °C'], answer: 1 },
    { q: 'Which part of the cell is called its powerhouse?', options: ['Nucleus', 'Ribosome', 'Mitochondria', 'Cell wall'], answer: 2 },
    { q: 'Which planet is closest to the Sun?', options: ['Mercury', 'Venus', 'Earth', 'Mars'], answer: 0 },
    { q: 'Which organ in the human body produces insulin?', options: ['Liver', 'Kidney', 'Pancreas', 'Heart'], answer: 2 },
    { q: 'Which force keeps us on the ground?', options: ['Magnetism', 'Friction', 'Gravity', 'Tension'], answer: 2 },
    { q: 'What is the SI unit of electrical resistance?', options: ['Volt', 'Ohm', 'Ampere', 'Watt'], answer: 1 },
    { q: 'How many bones are there in an adult human body?', options: ['186', '206', '226', '246'], answer: 1 },
    { q: "Which gas makes up most of Earth's atmosphere?", options: ['Oxygen', 'Carbon dioxide', 'Nitrogen', 'Argon'], answer: 2 },
    { q: 'Who proposed the theory of relativity?', options: ['Isaac Newton', 'Albert Einstein', 'Nikola Tesla', 'Galileo Galilei'], answer: 1 },
    { q: 'The speed of light in vacuum is about…', options: ['3,000 km/s', '30,000 km/s', '300,000 km/s', '3,000,000 km/s'], answer: 2 },
    { q: 'What is H₂O commonly called?', options: ['Salt', 'Water', 'Hydrogen peroxide', 'Ammonia'], answer: 1 }
  ],
  javascript: [
    { q: 'Which keyword declares a block-scoped variable that can be reassigned?', options: ['var', 'let', 'const', 'static'], answer: 1 },
    { q: 'What does typeof null return?', options: ['"null"', '"undefined"', '"object"', '"number"'], answer: 2 },
    { q: 'Which array method adds an item to the end of an array?', options: ['push()', 'pop()', 'shift()', 'unshift()'], answer: 0 },
    { q: 'What is the result of 2 + "2"?', options: ['4', '"22"', 'NaN', 'Error'], answer: 1 },
    { q: 'Which method returns the first element that matches a CSS selector?', options: ['getElementsByClassName()', 'querySelectorAll()', 'querySelector()', 'getElementsByTagName()'], answer: 2 },
    { q: 'What does === compare?', options: ['Only value', 'Value and type', 'Only type', 'Memory size'], answer: 1 },
    { q: 'Which event fires when a button is clicked?', options: ['hover', 'press', 'click', 'submit'], answer: 2 },
    { q: 'What does JSON.parse() do?', options: ['Turns an object into a JSON string', 'Turns a JSON string into a value/object', 'Sends JSON to a server', 'Validates HTML'], answer: 1 },
    { q: 'Which array method returns a new array with every item transformed?', options: ['forEach()', 'map()', 'find()', 'some()'], answer: 1 },
    { q: 'How do you write a single-line comment in JavaScript?', options: ['<!-- -->', '#', '//', '**'], answer: 2 },
    { q: 'What does DOM stand for?', options: ['Data Object Model', 'Document Object Model', 'Display Output Method', 'Digital Order Map'], answer: 1 },
    { q: 'Which function runs code once after a delay?', options: ['setInterval()', 'setTimeout()', 'delay()', 'wait()'], answer: 1 }
  ],
  india: [
    { q: 'What is the capital of India?', options: ['Mumbai', 'Kolkata', 'New Delhi', 'Chennai'], answer: 2 },
    { q: 'What is the national animal of India?', options: ['Lion', 'Tiger', 'Elephant', 'Peacock'], answer: 1 },
    { q: 'In which year did India become independent?', options: ['1945', '1947', '1950', '1952'], answer: 1 },
    { q: "Who wrote India's national anthem, 'Jana Gana Mana'?", options: ['Bankim Chandra Chattopadhyay', 'Rabindranath Tagore', 'Sarojini Naidu', 'Subramania Bharati'], answer: 1 },
    { q: 'How many states does India have?', options: ['26', '27', '28', '29'], answer: 2 },
    { q: "Which state is known as the 'Land of Five Rivers'?", options: ['Haryana', 'Punjab', 'Bihar', 'Assam'], answer: 1 },
    { q: 'What is the national flower of India?', options: ['Rose', 'Sunflower', 'Lotus', 'Marigold'], answer: 2 },
    { q: 'In which city is the Taj Mahal?', options: ['Delhi', 'Jaipur', 'Lucknow', 'Agra'], answer: 3 },
    { q: 'What is the capital of Gujarat?', options: ['Ahmedabad', 'Surat', 'Gandhinagar', 'Vadodara'], answer: 2 },
    { q: "Who is known as the 'Iron Man of India'?", options: ['Bhagat Singh', 'Sardar Vallabhbhai Patel', 'Subhas Chandra Bose', 'B. R. Ambedkar'], answer: 1 },
    { q: "Which mission landed near the Moon's south pole in 2023?", options: ['Chandrayaan-1', 'Mangalyaan', 'Chandrayaan-3', 'Aditya-L1'], answer: 2 },
    { q: 'Which river is the longest in India?', options: ['Yamuna', 'Godavari', 'Narmada', 'Ganga'], answer: 3 }
  ]
};
