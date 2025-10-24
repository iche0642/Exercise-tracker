const express = require('express')
const app = express()
const cors = require('cors')
require('dotenv').config()
const mongoose = require('mongoose');
mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });

app.use(express.urlencoded({ extended: false }));
app.use(express.json());

let exerciseSchema = new mongoose.Schema({
  username: { type: String, required: true },
  description: String,
  duration: Number,
  date: Date,
})

const exercise = mongoose.model('Exercise', exerciseSchema)

let userSchema = new mongoose.Schema({
  username: String
})

const user = mongoose.model('User', userSchema)

let logSchema = new mongoose.Schema({
  username: String,
  count: Number,
  log: [{
    description: String,
    duration: Number,
    date: Date,
  }]
})

const log = new mongoose.model('Log', logSchema)

app.use(cors())
app.use(express.static('public'))
app.get('/', (req, res) => {
  res.sendFile(__dirname + '/views/index.html')
});

app.post('/api/users', async (req, res) => {
  const username = req.body.username;

  if (!username) {
    return res.json({ error: 'invalid username' })
  }

const newUser = new user({
  username: username
})

  await newUser.save()

  res.json({
    _id: newUser._id, 
    username: newUser.username
  })
})

app.post('/api/users/:_id/exercises', async (req, res) => {
  const userId = req.params._id;
  const description = req.body.description;
  const duration = req.body.duration;
  let date = req.body.date;

  if (!duration || !description) {
    return res.json({ error: 'No duration or description' })
  }
  
  // If no date provided, use current date
  if (!date) {
    date = new Date();
  } else {
    date = new Date(date);
  }

  // Find the user first
  const foundUser = await user.findById(userId);
  if (!foundUser) {
    return res.json({ error: 'User not found' });
  }

  const newExercise = new exercise({
    username: foundUser.username,
    description: description,
    duration: Number(duration),
    date: date
  });

  await newExercise.save();

  res.json({
    _id: foundUser._id,
    username: foundUser.username,
    description: newExercise.description,
    duration: newExercise.duration, 
    date: date.toDateString()
  })
})


app.get('/api/users/:_id/logs', async (req, res) => {
  const userId = req.params._id;

  const from = req.query.from;
  const to = req.query.to;
  const limit = req.query.limit;

  const foundUser = await user.findById(userId);

  if (!foundUser) {
    return res.json({ error: 'User not found'})
  }

  let exercises = await exercise.find({ username: foundUser.username });

    // Apply filters if provided
  if (from) {
    exercises = exercises.filter(ex => new Date(ex.date) >= new Date(from));
  }
  if (to) {
    exercises = exercises.filter(ex => new Date(ex.date) <= new Date(to));
  }
  if (limit) {
    exercises = exercises.slice(0, parseInt(limit));
  }
  
  // Format the log
  const log = exercises.map(ex => ({
    description: ex.description,
    duration: ex.duration,
    date: ex.date.toDateString()
  }));
  
  res.json({
    _id: foundUser._id,
    username: foundUser.username,
    count: log.length,
    log: log
  });
});

app.get('/api/users', async (req, res) => {
  const users = await user.find({});
  res.json(users);
});


const listener = app.listen(process.env.PORT || 3000, () => {
  console.log('Your app is listening on port ' + listener.address().port)
})
