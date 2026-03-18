require('dotenv').config();
const mongoose = require('mongoose');
const Card     = require('./models/Card');
const cardsData = require('./veefriends_cards_metadata.json');

async function seedDatabase() {
  try {
    const mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI;
    console.log('Connecting to MongoDB...');
    await mongoose.connect(mongoUri, { useNewUrlParser: true, useUnifiedTopology: true });
    console.log('Connected');

    await Card.deleteMany({});
    console.log('Cleared existing cards');

    const inserted = await Card.insertMany(cardsData);
    console.log(`Inserted ${inserted.length} cards`);

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error);
    await mongoose.disconnect();
    process.exit(1);
  }
}

seedDatabase();
