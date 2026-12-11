import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { DEFAULT_ROLES } from '../utils/helpers.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'db.json');

const uid = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

function createInitialData() {
  return {
    roles: DEFAULT_ROLES.map((name) => ({ _id: uid(), name })),
    employees: [],
    entries: [],
    advances: [], // { month, employee, amount }
  };
}

function loadFromDisk() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      return {
        roles: Array.isArray(parsed.roles) ? parsed.roles : createInitialData().roles,
        employees: Array.isArray(parsed.employees) ? parsed.employees : [],
        entries: Array.isArray(parsed.entries) ? parsed.entries : [],
        advances: Array.isArray(parsed.advances) ? parsed.advances : [],
      };
    }
  } catch {
    // ignore read errors and start fresh
  }
  return createInitialData();
}

let state = loadFromDisk();

export function saveStore() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(state, null, 2), 'utf-8');
  } catch {
    // ignore write errors (e.g. read-only serverless fs)
  }
}

export function getStore() {
  return state;
}

export function genId() {
  return uid();
}
