// Extensible Modular Curriculum Registry for learn-python.telearn.best
// Add any new topic deck in the future by creating units/<slug>.js calling window.LP_COURSE.registerUnit({...})
// and including its <script> tag. Slides flow continuously in one unified experience with zero hardcoded counts!
(function (global) {
  "use strict";

  const units = [];

  function registerUnit(unit) {
    if (!unit || !unit.id) throw new Error("Unit requires an id");
    const idx = units.findIndex((u) => u.id === unit.id);
    if (idx >= 0) units[idx] = unit;
    else units.push(unit);
    units.sort((a, b) => Number(a.order || 0) - Number(b.order || 0));
  }

  function getUnits() {
    return units.slice();
  }

  function getUnit(id) {
    return units.find((u) => u.id === id) || units[0] || null;
  }

  function getAllSlides() {
    const flat = [];
    for (const u of units) {
      for (const s of u.slides || []) {
        flat.push({
          ...s,
          _unitId: u.id,
          _unitTitle: u.shortTitle || u.title,
          _unitBadge: u.badge || "",
          _globalIdx: flat.length,
        });
      }
    }
    return flat;
  }

  function getExerciseIds(unit) {
    const checks = new Set();
    const fills = new Set();
    const qa = new Set();
    const bebras = new Set();
    const labs = new Set();

    for (const s of unit?.slides || []) {
      if (s.quizKey) checks.add(`q_${s.quizKey}`);
      if (Array.isArray(s.readingIds)) {
        for (const id of s.readingIds) checks.add(id);
      }
      if (s.checkId) checks.add(s.checkId);
      if (s.bugKey) checks.add(`bug_${s.bugKey}`);
      if (s.fill && s.fill.id) fills.add(s.fill.id);
      if (s.codeFill && s.codeFill.id) fills.add(s.codeFill.id);
      if (s.paperCheck && s.paperCheck.id) fills.add(s.paperCheck.id);
      if (Array.isArray(s.fills)) {
        for (const f of s.fills) if (f && f.id) fills.add(f.id);
      }
      if (s.qa && s.qa.id) qa.add(s.qa.id);
      if (Array.isArray(s.qas)) {
        for (const q of s.qas) if (q && q.id) qa.add(q.id);
      }
      if (s.bebrasId) bebras.add(s.bebrasId);
      if (Array.isArray(s.bebrasIds)) {
        for (const id of s.bebrasIds) bebras.add(id);
      }
      if (s.labId) labs.add(s.labId);
      if (s.micro && s.micro.id) labs.add(s.micro.id);
      if (s.collab && s.collab.id) labs.add(s.collab.id);
      if (s.collab && s.collab.qa && s.collab.qa.id) qa.add(s.collab.qa.id);
      if (Array.isArray(s.drillIds)) {
        for (const id of s.drillIds) labs.add(id);
      }
    }

    const res = {
      checks: Array.from(checks),
      fills: Array.from(fills),
      qa: Array.from(qa),
      bebras: Array.from(bebras),
      labs: Array.from(labs),
    };
    res.total =
      res.checks.length +
      res.fills.length +
      res.qa.length +
      res.bebras.length +
      res.labs.length;
    return res;
  }

  function computeUnitProgress(unit, state) {
    const s = state || {};
    const ids = getExerciseIds(unit);
    const checksDone = ids.checks.filter((id) => s.checks?.[id]?.correct).length;
    const fillsDone = ids.fills.filter((id) => s.fills?.[id]?.passed).length;
    const qaDone = ids.qa.filter((id) => String(s.qa?.[id]?.text || "").trim().length >= 4).length;
    const bebrasDone = ids.bebras.filter((id) => s.bebras?.[id]?.correct).length;
    const labsDone = ids.labs.filter((id) => s.labs?.[id]?.passed).length;
    const done = checksDone + fillsDone + qaDone + bebrasDone + labsDone;
    const pct = ids.total > 0 ? Math.round((done / ids.total) * 100) : 0;
    return {
      checksDone,
      checksTotal: ids.checks.length,
      fillsDone,
      fillsTotal: ids.fills.length,
      qaDone,
      qaTotal: ids.qa.length,
      bebrasDone,
      bebrasTotal: ids.bebras.length,
      labsDone,
      labsTotal: ids.labs.length,
      done,
      total: ids.total,
      pct,
    };
  }

  function computeOverallProgress(state) {
    let total = 0;
    let done = 0;
    let checksDone = 0, checksTotal = 0;
    let fillsDone = 0, fillsTotal = 0;
    let qaDone = 0, qaTotal = 0;
    let bebrasDone = 0, bebrasTotal = 0;
    let labsDone = 0, labsTotal = 0;
    const byUnit = {};
    const unitMeta = {};

    for (const u of units) {
      const p = computeUnitProgress(u, state);
      byUnit[u.id] = p.pct;
      unitMeta[u.id] = u.shortTitle || u.title;
      total += p.total;
      done += p.done;
      checksDone += p.checksDone; checksTotal += p.checksTotal;
      fillsDone += p.fillsDone; fillsTotal += p.fillsTotal;
      qaDone += p.qaDone; qaTotal += p.qaTotal;
      bebrasDone += p.bebrasDone; bebrasTotal += p.bebrasTotal;
      labsDone += p.labsDone; labsTotal += p.labsTotal;
    }

    return {
      done,
      total,
      checksDone, checksTotal,
      fillsDone, fillsTotal,
      qaDone, qaTotal,
      bebrasDone, bebrasTotal,
      labsDone, labsTotal,
      overallPct: total > 0 ? Math.round((done / total) * 100) : 0,
      units: byUnit,
      unitMeta,
    };
  }

  global.LP_COURSE = {
    registerUnit,
    getUnits,
    getUnit,
    getAllSlides,
    getExerciseIds,
    computeUnitProgress,
    computeOverallProgress,
  };
})(window);
