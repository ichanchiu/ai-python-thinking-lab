// Extensible Modular Curriculum Registry for learn-python.telearn.best
// To add a new workshop in the future: create units/wXX.js calling window.LP_COURSE.registerUnit({...})
// and include its <script> tag. Zero changes needed in backend, database, course map, or teacher console!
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

  function getExerciseIds(unit) {
    const checks = [];
    const bebras = [];
    const labs = [];
    for (const s of unit?.slides || []) {
      if (s.kind === "check" && s.checkId) checks.push(s.checkId);
      if (s.kind === "bebras" && s.bebrasId) bebras.push(s.bebrasId);
      if (s.kind === "code" && s.labId) labs.push(s.labId);
    }
    return { checks, bebras, labs, total: checks.length + bebras.length + labs.length };
  }

  function computeUnitProgress(unit, state) {
    const s = state || {};
    const ids = getExerciseIds(unit);
    const checksDone = ids.checks.filter((id) => s.checks?.[id]?.correct).length;
    const bebrasDone = ids.bebras.filter((id) => s.bebras?.[id]?.correct).length;
    const labsDone = ids.labs.filter((id) => s.labs?.[id]?.passed).length;
    const done = checksDone + bebrasDone + labsDone;
    const pct = ids.total > 0 ? Math.round((done / ids.total) * 100) : 0;
    return {
      checksDone,
      checksTotal: ids.checks.length,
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
    const byUnit = {};
    const unitMeta = {};
    for (const u of units) {
      const p = computeUnitProgress(u, state);
      byUnit[u.id] = p.pct;
      unitMeta[u.id] = u.shortTitle || u.title;
      total += p.total;
      done += p.done;
    }
    return {
      done,
      total,
      overallPct: total > 0 ? Math.round((done / total) * 100) : 0,
      units: byUnit,
      unitMeta,
    };
  }

  global.LP_COURSE = {
    registerUnit,
    getUnits,
    getUnit,
    getExerciseIds,
    computeUnitProgress,
    computeOverallProgress,
  };
})(window);
