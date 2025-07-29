import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Single pool of axes - any can be paired with any other for maximum chaos
const allAxes = [
  // Classic personality
  ['Introverted', 'Extroverted'],
  ['Logical', 'Emotional'],
  ['Silly', 'Serious'],
  ['Calm', 'Energetic'],
  ['Messy', 'Organized'],
  ['Spontaneous', 'Planned'],
  ['Pessimistic', 'Optimistic'],
  ['Cautious', 'Adventurous'],
  ['Quiet', 'Loud'],
  ['Traditional', 'Modern'],
  ['Simple', 'Complex'],
  ['Practical', 'Creative'],
  ['Reserved', 'Outgoing'],
  ['Analytical', 'Intuitive'],
  ['Patient', 'Impatient'],
  ['Flexible', 'Stubborn'],
  
  // Lifestyle
  ['Early Bird', 'Night Owl'],
  ['Indoors', 'Outdoors'],
  ['Coffee', 'Tea'],
  ['Sweet', 'Savory'],
  ['Books', 'Movies'],
  ['Summer', 'Winter'],
  ['City', 'Nature'],
  ['Minimalist', 'Maximalist'],
  ['Vintage', 'Futuristic'],
  ['Comfort', 'Style'],
  ['Homebody', 'Traveler'],
  ['Routine', 'Variety'],
  
  // Food & drink
  ['Burrito', 'Taco'],
  ['Pizza', 'Burger'],
  ['Spicy', 'Mild'],
  ['Crunchy', 'Soft'],
  ['Chocolate', 'Vanilla'],
  ['Salty', 'Sweet'],
  ['Breakfast', 'Dinner'],
  ['Healthy', 'Indulgent'],
  ['Homemade', 'Takeout'],
  ['Vegetarian', 'Carnivore'],
  ['Beer', 'Wine'],
  ['Ice Cream', 'Cake'],
  
  // Entertainment
  ['Comedy', 'Drama'],
  ['Action', 'Romance'],
  ['Podcast', 'Music'],
  ['Gaming', 'Sports'],
  ['Fiction', 'Non-fiction'],
  ['Art', 'Science'],
  ['Theater', 'Concert'],
  ['Museum', 'Festival'],
  ['Board Games', 'Video Games'],
  ['Solo', 'Group'],
  ['Netflix', 'YouTube'],
  ['Reality TV', 'Documentary'],
  
  // Work & productivity
  ['Multitasker', 'Focus Mode'],
  ['Deadline', 'Process'],
  ['Team Player', 'Solo Worker'],
  ['Details', 'Big Picture'],
  ['Perfectionist', 'Good Enough'],
  ['Structured', 'Flexible'],
  ['Risk Taker', 'Play It Safe'],
  ['Innovation', 'Tradition'],
  ['Meetings', 'Deep Work'],
  ['Email', 'Slack'],
  
  // Abstract & philosophical
  ['Angel', 'Devil'],
  ['Order', 'Chaos'],
  ['Past', 'Future'],
  ['Dream', 'Reality'],
  ['Mind', 'Heart'],
  ['Question', 'Answer'],
  ['Known', 'Unknown'],
  ['Give', 'Receive'],
  ['Lead', 'Follow'],
  ['Truth', 'Kindness'],
  ['Justice', 'Mercy'],
  ['Freedom', 'Security'],
  ['Individual', 'Collective'],
  
  // Animals & nature
  ['Dog', 'Cat'],
  ['Bird', 'Fish'],
  ['Mountains', 'Ocean'],
  ['Forest', 'Desert'],
  ['Sunrise', 'Sunset'],
  ['Rain', 'Sunshine'],
  ['Eagle', 'Dove'],
  ['Wolf', 'Sheep'],
  ['Shark', 'Dolphin'],
  
  // Technology
  ['Digital', 'Analog'],
  ['Mac', 'PC'],
  ['Android', 'iPhone'],
  ['Streaming', 'Physical'],
  ['Social Media', 'Privacy'],
  ['Automated', 'Manual'],
  ['Cloud', 'Local'],
  ['Wireless', 'Wired'],
  ['TikTok', 'LinkedIn'],
  ['Discord', 'Telegram'],
  
  // Aesthetics
  ['Bright', 'Dark'],
  ['Warm', 'Cool'],
  ['Ornate', 'Plain'],
  ['Classic', 'Trendy'],
  ['Symmetry', 'Asymmetry'],
  ['Pattern', 'Solid'],
  ['Glitter', 'Matte'],
  
  // Communication
  ['Text', 'Call'],
  ['Meeting', 'Async'],
  ['Direct', 'Subtle'],
  ['Formal', 'Casual'],
  ['Listen', 'Talk'],
  ['Ask', 'Tell'],
  ['Emoji', 'Words'],
  
  // Time & space
  ['Now', 'Later'],
  ['Here', 'There'],
  ['Fast', 'Slow'],
  ['Big', 'Small'],
  ['Near', 'Far'],
  ['High', 'Low'],
  ['First', 'Last'],
  
  // Emotions
  ['Sad', 'Happy'],
  ['Angry', 'Calm'],
  ['Worried', 'Carefree'],
  ['Playful', 'Serious'],
  ['Confident', 'Humble'],
  ['Intense', 'Relaxed'],
  ['Nostalgic', 'Excited'],
  
  // Learning
  ['Theory', 'Practice'],
  ['Learn', 'Teach'],
  ['Memorize', 'Understand'],
  ['Facts', 'Ideas'],
  ['Expert', 'Beginner'],
  ['Specialist', 'Generalist'],
  
  // Money & values
  ['Save', 'Spend'],
  ['Quality', 'Quantity'],
  ['Experience', 'Things'],
  ['Luxury', 'Practical'],
  ['Frugal', 'Generous'],
  ['Time', 'Money'],
  ['Cash', 'Credit'],
  
  // Spicy/controversial additions
  ['Pineapple Pizza', 'No Pineapple'],
  ['Toilet Paper Over', 'Toilet Paper Under'],
  ['Oxford Comma', 'No Oxford Comma'],
  ['Crocs', 'Any Other Shoe'],
  ['Cilantro', 'Soap Taste'],
  ['Hot Dog', 'Sandwich'],
  ['Die Hard', 'Christmas Movie'],
  ['Cereal First', 'Milk First'],
  ['Ketchup', 'No Ketchup'],
  ['Socks with Sandals', 'Barefoot'],
  ['Marvel', 'DC'],
  ['Star Wars', 'Star Trek'],
  ['Tabs', 'Spaces'],
  ['Vim', 'Emacs'],
  ['Light Mode', 'Dark Mode'],
  
  // Modern dilemmas
  ['Read Receipts On', 'Read Receipts Off'],
  ['Notifications', 'Do Not Disturb'],
  ['Auto-Correct', 'Raw Typos'],
  ['Voice Message', 'Text'],
  ['Stories', 'Posts'],
  ['Like Everything', 'Selective Liker'],
  ['Share Location', 'Ghost Mode'],
  ['Public Profile', 'Private'],
  
  // Daily choices that reveal character
  ['Make Bed', 'Unmade Bed'],
  ['Shower Morning', 'Shower Night'],
  ['Alarm Snoozer', 'One Alarm'],
  ['Window Seat', 'Aisle Seat'],
  ['Elevator', 'Stairs'],
  ['Drive', 'Passenger'],
  ['Maps', 'Wing It'],
  ['Backup Plan', 'Spontaneous'],
  
  // Weird but revealing
  ['Wet Socks', 'Stubbed Toe'],
  ['Brain Freeze', 'Burnt Tongue'],
  ['Autocorrect Fail', 'Typo Send'],
  ['Overpacked', 'Forgot Something'],
  ['Too Hot', 'Too Cold'],
  ['Overdressed', 'Underdressed'],
  ['Cringe Memory', 'Awkward Silence'],
  
  // Philosophical extremes
  ['Chaos', 'Boredom'],
  ['Immortal', 'Forgotten'],
  ['Telepathy', 'Invisibility'],
  ['Time Travel', 'Teleportation'],
  ['Mind Reader', 'Future Seer'],
  ['Always Late', 'Always Early'],
  ['Overshare', 'Mysterious'],
  ['Confrontation', 'Passive Aggressive']
];

async function populateAxes() {
  console.log('Starting to populate daily alignment axes with CHAOS MODE...');
  
  const startDate = new Date();
  startDate.setHours(0, 0, 0, 0);
  
  const records = [];
  const totalDays = 150; // More than 100!
  
  for (let i = 0; i < totalDays; i++) {
    const date = new Date(startDate);
    date.setDate(startDate.getDate() + i);
    
    // Pick two completely random axes from the pool
    const xAxisIndex = Math.floor(Math.random() * allAxes.length);
    let yAxisIndex = Math.floor(Math.random() * allAxes.length);
    
    // Make sure X and Y are different (avoid same axis on both dimensions)
    while (yAxisIndex === xAxisIndex) {
      yAxisIndex = Math.floor(Math.random() * allAxes.length);
    }
    
    const xAxis = allAxes[xAxisIndex];
    const yAxis = allAxes[yAxisIndex];
    
    const record = {
      date,
      xNegativeLabel: xAxis[0],
      xPositiveLabel: xAxis[1],
      yNegativeLabel: yAxis[0],
      yPositiveLabel: yAxis[1],
    };
    
    records.push(record);
    
    // Fun emojis for spicy combinations
    const isSpicy = (
      xAxis.includes('Pineapple Pizza') || 
      yAxis.includes('Toilet Paper Over') ||
      xAxis.includes('Crocs') ||
      yAxis.includes('Cilantro') ||
      xAxis.includes('Socks with Sandals') ||
      yAxis.includes('Die Hard')
    );
    
    const emoji = isSpicy ? '🌶️' : '✨';
    console.log(`Day ${i + 1} ${emoji}: ${xAxis[0]} ↔ ${xAxis[1]} vs ${yAxis[0]} ↔ ${yAxis[1]}`);
  }
  
  try {
    // Use createMany for better performance
    await prisma.dailyAlignmentAxes.createMany({
      data: records,
      skipDuplicates: true, // Skip if date already exists
    });
    
    console.log(`\n🎉 Successfully created ${records.length} daily alignment axes entries!`);
    console.log(`🌶️ Including controversial combinations for maximum chaos!`);
    console.log(`📅 Covers ${totalDays} days starting from today`);
  } catch (error) {
    console.error('❌ Error creating entries:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the script
populateAxes().catch(console.error); 