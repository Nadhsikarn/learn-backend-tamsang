// รวมบทเรียนทั้งหมด ใช้ร่วมกันทั้งหน้าเว็บและ backend ของเกม
import overview from './ch1-overview.js';
import backend from './ch2-backend.js';
import database from './ch3-database.js';
import connect from './ch4-connect.js';
import project from './ch5-project.js';
import ship from './ch6-ship.js';
import { drills } from './drills.js';
import { stageById } from './workbook.js';

export const chapters = [overview, backend, database, connect, project, ship];
export const lessons = chapters.flatMap((c) => c.lessons);

export const stepById = {};
export const cardById = {};
const lessonByStep = {};

for (const chapter of chapters) {
  for (const lesson of chapter.lessons) {
    lesson.chapter = chapter;
    const extra = drills[lesson.id];
    if (extra) {
      lesson.steps.push(...extra.steps);
      lesson.minutes += extra.minutes;
    }
    lesson.steps.forEach((step, i) => {
      step.id = `${lesson.id}.${i + 1}`;
      if (step.type === 'workbook') step.title = stageById[step.stage].title;
      stepById[step.id] = step;
      lessonByStep[step.id] = lesson;
    });
    lesson.cards.forEach((card, i) => {
      card.id = `${lesson.id}.card${i + 1}`;
      card.lesson = lesson;
      cardById[card.id] = card;
    });
  }
}

export const lessonOfStep = (id) => lessonByStep[id];
