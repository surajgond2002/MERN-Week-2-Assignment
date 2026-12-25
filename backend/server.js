import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const { MONGO_URI, JWT_SECRET, CLIENT_ORIGIN, PORT = 5000 } = process.env;
if (!MONGO_URI || !JWT_SECRET || JWT_SECRET.length < 32 || JWT_SECRET.startsWith('replace_')) {
  throw new Error('Set MONGO_URI and a unique JWT_SECRET (at least 32 characters) in .env');
}
const app = express();
app.use(cors({ origin: CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '32kb' }));
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false }
}, { timestamps: true });
const owner = { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true };
const taskSchema = new mongoose.Schema({ owner, title: { type: String, required: true, trim: true, maxlength: 150 }, completed: { type: Boolean, default: false } }, { timestamps: true });
const noteSchema = new mongoose.Schema({ owner, title: { type: String, required: true, trim: true, maxlength: 150 }, content: { type: String, default: '', maxlength: 5000 } }, { timestamps: true });
const User = mongoose.model('User', userSchema);
const Task = mongoose.model('Task', taskSchema);
const Note = mongoose.model('Note', noteSchema);
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const clean = (v) => typeof v === 'string' ? v.trim() : '';
const emailOf = (v) => clean(v).toLowerCase();
const tokenFor = (user) => jwt.sign({ sub: user.id }, JWT_SECRET, { algorithm: 'HS256', expiresIn: '1h' });
const publicUser = (user) => ({ id: user.id, name: user.name, email: user.email });
function auth(req, res, next) {
  const match = /^Bearer (\S+)$/.exec(req.get('Authorization') || '');
  if (!match) return res.status(401).json({ message: 'Login required' });
  try {
    const payload = jwt.verify(match[1], JWT_SECRET, { algorithms: ['HS256'] });
    if (!mongoose.isValidObjectId(payload.sub)) throw new Error('Invalid subject');
    req.userId = payload.sub; next();
  } catch { res.status(401).json({ message: 'Invalid or expired token' }); }
}
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.post('/api/auth/register', wrap(async (req, res) => {
  const name = clean(req.body?.name), email = emailOf(req.body?.email), password = req.body?.password;
  if (!name || name.length > 80 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password) > 72)
    return res.status(400).json({ message: 'Enter a name, valid email, and password of at least 8 characters (max 72 bytes).' });
  if (await User.exists({ email })) return res.status(409).json({ message: 'Email already registered' });
  const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 12) });
  res.status(201).json({ user: publicUser(user), token: tokenFor(user) });
}));
app.post('/api/auth/login', wrap(async (req, res) => {
  const email = emailOf(req.body?.email), password = req.body?.password;
  if (typeof password !== 'string' || Buffer.byteLength(password) > 72) return res.status(400).json({ message: 'Invalid credentials' });
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) return res.status(401).json({ message: 'Invalid email or password' });
  res.json({ user: publicUser(user), token: tokenFor(user) });
}));
function fields(body, kind, creating) {
  const b = body || {}, out = {};
  if (creating || Object.hasOwn(b, 'title')) {
    out.title = clean(b.title);
    if (!out.title || out.title.length > 150) throw Object.assign(new Error('Title must contain 1–150 characters'), { status: 400 });
  }
  if (kind === 'task' && Object.hasOwn(b, 'completed')) {
    if (typeof b.completed !== 'boolean') throw Object.assign(new Error('completed must be true or false'), { status: 400 });
    out.completed = b.completed;
  }
  if (kind === 'note' && Object.hasOwn(b, 'content')) {
    if (typeof b.content !== 'string' || b.content.length > 5000) throw Object.assign(new Error('Content must be text, max 5000 characters'), { status: 400 });
    out.content = b.content;
  }
  if (!creating && !Object.keys(out).length) throw Object.assign(new Error('No valid fields supplied'), { status: 400 });
  return out;
}
function crud(path, Model, kind) {
  const router = express.Router();
  router.use(auth);
  router.param('id', (req, res, next, id) => mongoose.isValidObjectId(id) ? next() : res.status(400).json({ message: 'Invalid ID' }));
  const filter = req => ({ _id: req.params.id, owner: req.userId });
  router.get('/', wrap(async (req, res) => res.json(await Model.find({ owner: req.userId }).sort({ createdAt: -1 }))));
  router.post('/', wrap(async (req, res) => res.status(201).json(await Model.create({ ...fields(req.body, kind, true), owner: req.userId }))));
  router.get('/:id', wrap(async (req, res) => {
    const item = await Model.findOne(filter(req));
    return item ? res.json(item) : res.status(404).json({ message: 'Item not found' });
  }));
  router.put('/:id', wrap(async (req, res) => {
    const item = await Model.findOneAndUpdate(filter(req), { $set: fields(req.body, kind, false) }, { new: true, runValidators: true });
    return item ? res.json(item) : res.status(404).json({ message: 'Item not found' });
  }));
  router.delete('/:id', wrap(async (req, res) => {
    const item = await Model.findOneAndDelete(filter(req));
    return item ? res.status(204).end() : res.status(404).json({ message: 'Item not found' });
  }));
  app.use(path, router);
}
crud('/api/tasks', Task, 'task');
crud('/api/notes', Note, 'note');
app.use((req, res) => res.status(404).json({ message: 'Route not found' }));
app.use((err, req, res, next) => {
  if (err.code === 11000) return res.status(409).json({ message: 'Email already registered' });
  if (err.name === 'ValidationError' || err.name === 'CastError') return res.status(400).json({ message: 'Invalid data' });
  if (err.status && err.status < 500) return res.status(err.status).json({ message: err.message });
  console.error(err.message); res.status(500).json({ message: 'Server error' });
});
await mongoose.connect(MONGO_URI);
await User.init();
app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
