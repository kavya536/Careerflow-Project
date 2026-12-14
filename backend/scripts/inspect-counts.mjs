import mongoose from 'mongoose';

await mongoose.connect('mongodb://127.0.0.1:27017/careerflow');
const users = await mongoose.connection.collection('users').countDocuments();
const apps = await mongoose.connection.collection('applications').countDocuments();
const interviews = await mongoose.connection.collection('interviews').countDocuments();
const sample = await mongoose.connection.collection('users').findOne(
  { email: 'qa-1797184654382@careerflow.test' },
  { projection: { email: 1, password: 1 } },
);
const hashed = typeof sample?.password === 'string' && sample.password.startsWith('$2');
console.log(JSON.stringify({ users, apps, interviews, prevQaUser: Boolean(sample), hashed }));
await mongoose.disconnect();
