import React, { useState, useEffect, useCallback, useRef } from "react";

const START_DATE = new Date(2026, 1, 23);
const TOTAL_DAYS = 100;
const TIME_SLOTS = ["아침", "점심", "저녁"];
const DEFAULT_ITEMS = [
  { id: "A", name: "A" },
  { id: "B", name: "B" },
  { id: "C", name: "C" },
  { id: "D", name: "D" },
  { id: "E", name: "E" },
  { id: "F", name: "F" },
  { id: "G", name: "G" },
];
const STORAGE_KEY = "prayer-checklist-100days";
const ITEMS_KEY = "prayer-checklist-items";

function formatDate(dayIndex) {
  const d = new Date(START_DATE);
  d.setDate(d.getDate() + dayIndex);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const weekdays = ["일", "월", "화", "수", "목", "금", "토"];
  return { full: `${y}-${m}-${dd}`, short: `${m}/${dd}`, weekday: weekdays[d.getDay()], date: d };
}

function getDayDiff() {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const start = new Date(START_DATE); start.setHours(0, 0, 0, 0);
  return Math.max(0, Math.min(Math.floor((today - start) / 86400000), TOTAL_DAYS - 1));
}

function loadData() { try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; } catch { return {}; } }
function saveToStorage(data) { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch {} }
function loadItems() { try { return JSON.parse(localStorage.getItem(ITEMS_KEY)) || DEFAULT_ITEMS; } catch { return DEFAULT_ITEMS; } }
function saveItemsToStorage(items) { try { localStorage.setItem(ITEMS_KEY, JSON.stringify(items)); } catch {} }

function getNextId(existingItems) {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const used = new Set(existingItems.map(i => i.id));
  for (const c of chars) { if (!used.has(c)) return c; }
  for (let i = 1; i <= 99; i++) { const id = "X" + i; if (!used.has(id)) return id; }
  return "ID" + Date.now();
}

function ProgressRing({ checked, total }) {
  const pct = total > 0 ? (checked / total) * 100 : 0;
  const r = 54, circ = 2 * Math.PI * r;
  return (
    <svg width="140" height="140" viewBox="0 0 140 140" style={{ display: "block" }}>
      <circle cx="70" cy="70" r={r} fill="none" stroke="#2a2a3a" strokeWidth="10" />
      <circle cx="70" cy="70" r={r} fill="none" stroke="url(#rg)" strokeWidth="10"
        strokeDasharray={circ} strokeDashoffset={circ - (pct / 100) * circ}
        strokeLinecap="round" transform="rotate(-90 70 70)"
        style={{ transition: "stroke-dashoffset 0.6s ease" }} />
      <defs><linearGradient id="rg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#f0c27f" /><stop offset="100%" stopColor="#fc5c7d" />
      </linearGradient></defs>
      <text x="70" y="64" textAnchor="middle" fill="#f0c27f" fontSize="28" fontWeight="700"
        fontFamily="'Noto Serif KR', serif">{Math.round(pct)}%</text>
      <text x="70" y="88" textAnchor="middle" fill="#9a8c7a" fontSize="12"
        fontFamily="'Noto Sans KR', sans-serif">{checked} / {total}</text>
    </svg>
  );
}

function ItemSettings({ items, onUpdate, onClose }) {
  const [localItems, setLocalItems] = useState(items.map(i => ({ ...i })));
  const [editingIdx, setEditingIdx] = useState(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (editingIdx !== null && inputRef.current) inputRef.current.focus();
  }, [editingIdx]);

  const handleRename = (idx, newName) => {
    const updated = [...localItems];
    updated[idx] = { ...updated[idx], name: newName };
    setLocalItems(updated);
  };

  const handleAdd = () => {
    const newId = getNextId(localItems);
    const updated = [...localItems, { id: newId, name: "항목 " + (localItems.length + 1) }];
    setLocalItems(updated);
    setEditingIdx(updated.length - 1);
  };

  const handleDelete = (idx) => {
    if (localItems.length <= 1) return;
    if (!window.confirm('"' + localItems[idx].name + '" 항목을 삭제하시겠습니까?\n해당 항목의 체크 기록도 함께 사라집니다.')) return;
    setLocalItems(localItems.filter((_, i) => i !== idx));
    setEditingIdx(null);
  };

  const handleSave = () => {
    const cleaned = localItems.map(i => ({ ...i, name: i.name.trim() || i.id }));
    onUpdate(cleaned);
    onClose();
  };

  const handleMove = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= localItems.length) return;
    const updated = [...localItems];
    [updated[idx], updated[target]] = [updated[target], updated[idx]];
    setLocalItems(updated);
    setEditingIdx(null);
  };

  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 1000,
      background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)",
      display: "flex", alignItems: "center", justifyContent: "center", padding: 16,
    }} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div style={{
        background: "#15141e", borderRadius: 20, border: "1px solid #2a2a3a",
        width: "100%", maxWidth: 440, maxHeight: "85vh",
        display: "flex", flexDirection: "column", animation: "fadeSlide 0.25s ease",
      }}>
        <div style={{
          padding: "20px 20px 16px", borderBottom: "1px solid #2a2a3a",
          display: "flex", alignItems: "center", justifyContent: "space-between",
        }}>
          <h2 style={{ color: "#f0c27f", fontSize: 18, fontWeight: 700, fontFamily: "'Noto Serif KR', serif" }}>
            ⚙️ 체크 항목 설정
          </h2>
          <button onClick={onClose} style={{
            background: "none", border: "none", color: "#666", fontSize: 24, cursor: "pointer", padding: 4, lineHeight: 1,
          }}>×</button>
        </div>

        <div style={{ flex: 1, overflowY: "auto", padding: "12px 20px" }}>
          {localItems.map((item, idx) => (
            <div key={item.id + "-" + idx} style={{
              display: "flex", alignItems: "center", gap: 8, padding: "10px 0",
              borderBottom: idx < localItems.length - 1 ? "1px solid #1e1e2e" : "none",
            }}>
              <span style={{
                color: "#555", fontSize: 12, fontWeight: 600, width: 20, textAlign: "center",
                fontFamily: "'Noto Sans KR', sans-serif", flexShrink: 0,
              }}>{idx + 1}</span>

              <span style={{
                background: "#2a2a3a", color: "#9a8c7a", fontSize: 11, fontWeight: 700,
                padding: "3px 8px", borderRadius: 6, flexShrink: 0, minWidth: 28, textAlign: "center",
              }}>{item.id}</span>

              {editingIdx === idx ? (
                <input ref={inputRef} value={item.name}
                  onChange={(e) => handleRename(idx, e.target.value)}
                  onBlur={() => setEditingIdx(null)}
                  onKeyDown={(e) => { if (e.key === "Enter") setEditingIdx(null); }}
                  maxLength={20}
                  style={{
                    flex: 1, background: "#1a1a2a", border: "1.5px solid #f0c27f",
                    borderRadius: 8, color: "#e0d5c5", fontSize: 14, padding: "6px 10px",
                    outline: "none", fontFamily: "'Noto Sans KR', sans-serif", minWidth: 0,
                  }} />
              ) : (
                <div onClick={() => setEditingIdx(idx)} style={{
                  flex: 1, color: "#e0d5c5", fontSize: 14, padding: "6px 10px",
                  borderRadius: 8, cursor: "pointer", minWidth: 0,
                  background: "#1a1a2a", border: "1.5px solid #2a2a3a",
                  overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                  fontFamily: "'Noto Sans KR', sans-serif",
                }}>{item.name}</div>
              )}

              <div style={{ display: "flex", flexDirection: "column", gap: 2, flexShrink: 0 }}>
                <button onClick={() => handleMove(idx, -1)} disabled={idx === 0} style={{
                  background: "none", border: "none", color: idx === 0 ? "#333" : "#666",
                  fontSize: 10, cursor: idx === 0 ? "default" : "pointer", padding: "0 4px", lineHeight: 1,
                }}>▲</button>
                <button onClick={() => handleMove(idx, 1)} disabled={idx === localItems.length - 1} style={{
                  background: "none", border: "none",
                  color: idx === localItems.length - 1 ? "#333" : "#666",
                  fontSize: 10, cursor: idx === localItems.length - 1 ? "default" : "pointer",
                  padding: "0 4px", lineHeight: 1,
                }}>▼</button>
              </div>

              <button onClick={() => handleDelete(idx)} disabled={localItems.length <= 1} style={{
                background: "none", border: "none",
                color: localItems.length <= 1 ? "#333" : "#664444",
                fontSize: 16, cursor: localItems.length <= 1 ? "default" : "pointer",
                padding: "0 4px", flexShrink: 0,
              }}>✕</button>
            </div>
          ))}

          <button onClick={handleAdd} style={{
            width: "100%", marginTop: 12, padding: "12px 0",
            borderRadius: 10, border: "1.5px dashed #3a3a4a",
            background: "transparent", color: "#9a8c7a",
            fontSize: 14, fontWeight: 600, cursor: "pointer",
            fontFamily: "'Noto Sans KR', sans-serif",
            display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
          }}><span style={{ fontSize: 18 }}>+</span> 항목 추가</button>

          <p style={{ color: "#555", fontSize: 11, marginTop: 12, lineHeight: 1.6, fontFamily: "'Noto Sans KR', sans-serif" }}>
            💡 항목 이름을 터치하면 수정할 수 있습니다. ▲▼ 버튼으로 순서를 변경할 수 있습니다.
          </p>
        </div>

        <div style={{ padding: "16px 20px", borderTop: "1px solid #2a2a3a", display: "flex", gap: 10 }}>
          <button onClick={onClose} style={{
            flex: 1, padding: "12px 0", borderRadius: 10,
            border: "1.5px solid #3a3a4a", background: "transparent",
            color: "#888", fontSize: 14, fontWeight: 600, cursor: "pointer",
            fontFamily: "'Noto Sans KR', sans-serif",
          }}>취소</button>
          <button onClick={handleSave} style={{
            flex: 1, padding: "12px 0", borderRadius: 10, border: "none",
            background: "linear-gradient(135deg, #f0c27f, #fc5c7d)",
            color: "#fff", fontSize: 14, fontWeight: 700, cursor: "pointer",
            fontFamily: "'Noto Sans KR', sans-serif",
          }}>저장</button>
        </div>
      </div>
    </div>
  );
}

function DayCard({ dayIndex, data, checkItems, onToggle, onMemo, isToday, isExpanded, onExpand }) {
  const { short, weekday, date } = formatDate(dayIndex);
  const dayNum = dayIndex + 1;
  const isSun = date.getDay() === 0, isSat = date.getDay() === 6;
  const totalChecks = TIME_SLOTS.length * checkItems.length;
  let checkedCount = 0;
  TIME_SLOTS.forEach(t => checkItems.forEach(item => {
    if (data?.checks?.[t + "-" + item.id]) checkedCount++;
  }));
  const pct = totalChecks > 0 ? Math.round((checkedCount / totalChecks) * 100) : 0;
  const isComplete = checkedCount === totalChecks && totalChecks > 0;
  const cols = Math.min(checkItems.length, 7);

  return (
    <div style={{
      background: isToday ? "linear-gradient(135deg, #1e1b2e, #2a2040)"
        : isComplete ? "linear-gradient(135deg, #1a2a1a, #1e2e1e)" : "#15141e",
      borderRadius: 16,
      border: isToday ? "2px solid #f0c27f" : isComplete ? "2px solid #4a7a4a" : "1px solid #2a2a3a",
      overflow: "hidden", transition: "all 0.3s ease",
      boxShadow: isToday ? "0 0 20px rgba(240,194,127,0.15)" : "none",
    }}>
      <div onClick={onExpand} style={{
        display: "flex", alignItems: "center", padding: "14px 18px",
        cursor: "pointer", gap: 12, userSelect: "none",
      }}>
        <div style={{
          width: 44, height: 44, borderRadius: 12,
          background: isComplete ? "linear-gradient(135deg, #4a7a4a, #6a9a6a)"
            : isToday ? "linear-gradient(135deg, #f0c27f, #fc5c7d)" : "#2a2a3a",
          display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
          fontSize: 16, fontWeight: 700, color: isComplete || isToday ? "#fff" : "#888",
          fontFamily: "'Noto Serif KR', serif",
        }}>{isComplete ? "✓" : dayNum}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{
              color: isSun ? "#fc5c7d" : isSat ? "#5c7cfc" : "#e0d5c5",
              fontSize: 15, fontWeight: 600, fontFamily: "'Noto Sans KR', sans-serif",
            }}>{short} ({weekday})</span>
            {isToday && <span style={{
              background: "linear-gradient(135deg, #f0c27f, #fc5c7d)",
              color: "#fff", fontSize: 10, fontWeight: 700, padding: "2px 8px", borderRadius: 10,
            }}>오늘</span>}
          </div>
          <div style={{ marginTop: 4, height: 4, borderRadius: 2, background: "#2a2a3a", overflow: "hidden" }}>
            <div style={{
              height: "100%", borderRadius: 2, width: pct + "%",
              background: isComplete ? "linear-gradient(90deg, #4a7a4a, #6a9a6a)" : "linear-gradient(90deg, #f0c27f, #fc5c7d)",
              transition: "width 0.4s ease",
            }} />
          </div>
        </div>
        <span style={{ color: "#888", fontSize: 12, fontFamily: "'Noto Sans KR', sans-serif", flexShrink: 0 }}>
          {checkedCount}/{totalChecks}
        </span>
        <span style={{
          color: "#666", fontSize: 18, flexShrink: 0,
          transform: isExpanded ? "rotate(180deg)" : "rotate(0deg)",
          transition: "transform 0.3s ease",
        }}>▾</span>
      </div>

      {isExpanded && (
        <div style={{ padding: "0 18px 18px", animation: "fadeSlide 0.25s ease" }}>
          {TIME_SLOTS.map(slot => {
            const icon = slot === "아침" ? "🌅" : slot === "점심" ? "☀️" : "🌙";
            return (
              <div key={slot} style={{ marginTop: 12 }}>
                <div style={{
                  color: "#9a8c7a", fontSize: 13, fontWeight: 600, marginBottom: 8,
                  fontFamily: "'Noto Sans KR', sans-serif",
                  display: "flex", alignItems: "center", gap: 6,
                }}><span>{icon}</span> {slot}</div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(" + cols + ", 1fr)", gap: 6 }}>
                  {checkItems.map(item => {
                    const key = slot + "-" + item.id;
                    const checked = data?.checks?.[key] || false;
                    const label = item.name.length <= 3 ? item.name : item.name.substring(0, 2) + "…";
                    return (
                      <button key={key} onClick={() => onToggle(dayIndex, key)} title={item.name}
                        style={{
                          width: "100%", aspectRatio: "1", borderRadius: 10,
                          border: checked ? "none" : "1.5px solid #3a3a4a",
                          background: checked ? "linear-gradient(135deg, #f0c27f, #fc5c7d)" : "#1a1a2a",
                          color: checked ? "#fff" : "#666", fontSize: 11, fontWeight: 700,
                          cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
                          transition: "all 0.2s ease", fontFamily: "'Noto Sans KR', sans-serif",
                          boxShadow: checked ? "0 2px 8px rgba(240,194,127,0.3)" : "none",
                          padding: 2, lineHeight: 1.1, textAlign: "center", overflow: "hidden",
                        }}>{checked ? "✓" : label}</button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          <div style={{ marginTop: 16 }}>
            <div style={{
              color: "#9a8c7a", fontSize: 13, fontWeight: 600, marginBottom: 6,
              fontFamily: "'Noto Sans KR', sans-serif",
              display: "flex", alignItems: "center", gap: 6,
            }}>📝 메모</div>
            <textarea value={data?.memo || ""} onChange={e => onMemo(dayIndex, e.target.value)}
              placeholder="기도 제목이나 메모를 남겨보세요..." rows={2}
              style={{
                width: "100%", background: "#1a1a2a", border: "1.5px solid #3a3a4a",
                borderRadius: 10, color: "#e0d5c5", fontSize: 14, padding: "10px 12px",
                resize: "vertical", outline: "none", fontFamily: "'Noto Sans KR', sans-serif",
                boxSizing: "border-box", lineHeight: 1.5,
              }} />
          </div>

          <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
            <button onClick={() => {
              TIME_SLOTS.forEach(s => checkItems.forEach(i => {
                if (!data?.checks?.[s + "-" + i.id]) onToggle(dayIndex, s + "-" + i.id);
              }));
            }} style={{
              flex: 1, padding: "10px 0", borderRadius: 10, border: "1.5px solid #3a3a4a",
              background: "transparent", color: "#9a8c7a", fontSize: 13, fontWeight: 600,
              cursor: "pointer", fontFamily: "'Noto Sans KR', sans-serif",
            }}>전체 체크 ✓</button>
            <button onClick={() => {
              TIME_SLOTS.forEach(s => checkItems.forEach(i => {
                if (data?.checks?.[s + "-" + i.id]) onToggle(dayIndex, s + "-" + i.id);
              }));
            }} style={{
              flex: 1, padding: "10px 0", borderRadius: 10, border: "1.5px solid #3a3a4a",
              background: "transparent", color: "#666", fontSize: 13, fontWeight: 600,
              cursor: "pointer", fontFamily: "'Noto Sans KR', sans-serif",
            }}>전체 해제 ✕</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [allData, setAllData] = useState(function() { return loadData(); });
  const [checkItems, setCheckItems] = useState(function() { return loadItems(); });
  const [expandedDay, setExpandedDay] = useState(null);
  const [saving, setSaving] = useState(false);
  const [view, setView] = useState("list");
  const [searchDay, setSearchDay] = useState("");
  const [showSettings, setShowSettings] = useState(false);
  const saveTimeout = useRef(null);
  const todayRef = useRef(null);
  const todayIndex = getDayDiff();

  useEffect(function() { setExpandedDay(todayIndex); }, [todayIndex]);
  useEffect(function() {
    if (todayRef.current) setTimeout(function() { if (todayRef.current) todayRef.current.scrollIntoView({ behavior: "smooth", block: "center" }); }, 300);
  }, []);

  const persistData = useCallback(function(newData) {
    if (saveTimeout.current) clearTimeout(saveTimeout.current);
    setSaving(true);
    saveTimeout.current = setTimeout(function() { saveToStorage(newData); setSaving(false); }, 400);
  }, []);

  const handleToggle = useCallback(function(dayIndex, key) {
    setAllData(function(prev) {
      var dk = "day-" + dayIndex;
      var dd = prev[dk] || { checks: {}, memo: "" };
      var nc = Object.assign({}, dd.checks);
      nc[key] = !nc[key];
      var nd = Object.assign({}, prev);
      nd[dk] = Object.assign({}, dd, { checks: nc });
      persistData(nd);
      return nd;
    });
  }, [persistData]);

  const handleMemo = useCallback(function(dayIndex, text) {
    setAllData(function(prev) {
      var dk = "day-" + dayIndex;
      var dd = prev[dk] || { checks: {}, memo: "" };
      var nd = Object.assign({}, prev);
      nd[dk] = Object.assign({}, dd, { memo: text });
      persistData(nd);
      return nd;
    });
  }, [persistData]);

  const handleUpdateItems = useCallback(function(newItems) {
    setCheckItems(newItems);
    saveItemsToStorage(newItems);
  }, []);

  var totalPossible = TOTAL_DAYS * TIME_SLOTS.length * checkItems.length;
  var totalChecked = 0, completeDays = 0;
  for (var i = 0; i < TOTAL_DAYS; i++) {
    var dd = allData["day-" + i]; var dc = 0;
    if (dd && dd.checks) TIME_SLOTS.forEach(function(t) { checkItems.forEach(function(item) {
      if (dd.checks[t + "-" + item.id]) { totalChecked++; dc++; }
    }); });
    if (dc === TIME_SLOTS.length * checkItems.length) completeDays++;
  }

  var currentStreak = 0;
  for (var j = todayIndex; j >= 0; j--) {
    var sd = allData["day-" + j]; var sc = 0;
    if (sd && sd.checks) TIME_SLOTS.forEach(function(t) { checkItems.forEach(function(item) {
      if (sd.checks[t + "-" + item.id]) sc++;
    }); });
    if (sc > 0) currentStreak++; else break;
  }

  var filteredDays = [];
  for (var k = 0; k < TOTAL_DAYS; k++) {
    if (searchDay) {
      var info = formatDate(k);
      if (info.full.includes(searchDay) || info.short.includes(searchDay) || String(k + 1) === searchDay)
        filteredDays.push(k);
    } else filteredDays.push(k);
  }

  return (
    <div style={{ minHeight: "100vh", background: "#0e0d16", fontFamily: "'Noto Sans KR', sans-serif", paddingBottom: 80 }}>
      {showSettings && <ItemSettings items={checkItems} onUpdate={handleUpdateItems} onClose={function() { setShowSettings(false); }} />}

      <div style={{
        position: "sticky", top: 0, zIndex: 100,
        background: "rgba(14,13,22,0.92)", backdropFilter: "blur(20px)",
        borderBottom: "1px solid #1a1a2a", padding: "16px 20px 12px",
      }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", maxWidth: 600, margin: "0 auto" }}>
          <div>
            <h1 style={{
              fontSize: 22, fontWeight: 900, color: "#f0c27f",
              fontFamily: "'Noto Serif KR', serif", letterSpacing: -0.5, lineHeight: 1.2,
            }}>🙏 100일 기도</h1>
            <p style={{ color: "#666", fontSize: 12, marginTop: 2 }}>
              {formatDate(0).full} ~ {formatDate(99).full}
              <span style={{ marginLeft: 8, color: "#555" }}>·</span>
              <span style={{ marginLeft: 8, color: "#9a8c7a" }}>{checkItems.length}개 항목</span>
            </p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {saving && <span style={{ color: "#f0c27f", fontSize: 11, animation: "pulse 1s infinite" }}>저장중...</span>}
            <button onClick={function() { setShowSettings(true); }} style={{
              width: 36, height: 36, borderRadius: 10, border: "1px solid #2a2a3a", background: "#1a1a2a",
              color: "#888", fontSize: 16, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
            }} title="체크 항목 설정">⚙️</button>
            <div style={{ display: "flex", background: "#1a1a2a", borderRadius: 10, border: "1px solid #2a2a3a" }}>
              {["list", "stats"].map(function(v) { return (
                <button key={v} onClick={function() { setView(v); }} style={{
                  padding: "8px 14px", border: "none", borderRadius: 10,
                  background: view === v ? "linear-gradient(135deg, #f0c27f, #fc5c7d)" : "transparent",
                  color: view === v ? "#fff" : "#666", fontSize: 13, fontWeight: 600, cursor: "pointer",
                }}>{v === "list" ? "목록" : "통계"}</button>
              ); })}
            </div>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 600, margin: "0 auto", padding: "0 16px" }}>
        {view === "stats" ? (
          <div style={{ paddingTop: 24, animation: "fadeSlide 0.3s ease" }}>
            <div style={{ background: "#15141e", borderRadius: 20, border: "1px solid #2a2a3a", padding: 28, textAlign: "center", marginBottom: 16 }}>
              <div style={{ display: "flex", justifyContent: "center", marginBottom: 16 }}>
                <ProgressRing checked={totalChecked} total={totalPossible} />
              </div>
              <h2 style={{ color: "#e0d5c5", fontSize: 18, fontWeight: 700, fontFamily: "'Noto Serif KR', serif" }}>전체 진행률</h2>
              <p style={{ color: "#666", fontSize: 13, marginTop: 4 }}>
                매일 {TIME_SLOTS.length}타임 × {checkItems.length}항목 = {TIME_SLOTS.length * checkItems.length}개 · 총 {totalPossible}개 중 {totalChecked}개 완료
              </p>
            </div>

            <div style={{ background: "#15141e", borderRadius: 20, border: "1px solid #2a2a3a", padding: 20, marginBottom: 16 }}>
              <h3 style={{ color: "#e0d5c5", fontSize: 15, fontWeight: 700, marginBottom: 14, fontFamily: "'Noto Serif KR', serif" }}>항목별 현황</h3>
              {checkItems.map(function(item) {
                var itemTotal = TOTAL_DAYS * TIME_SLOTS.length;
                var itemChecked = 0;
                for (var di = 0; di < TOTAL_DAYS; di++) {
                  var ddd = allData["day-" + di];
                  if (ddd && ddd.checks) TIME_SLOTS.forEach(function(t) { if (ddd.checks[t + "-" + item.id]) itemChecked++; });
                }
                var itemPct = itemTotal > 0 ? Math.round((itemChecked / itemTotal) * 100) : 0;
                return (
                  <div key={item.id} style={{ marginBottom: 10 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                      <span style={{ color: "#e0d5c5", fontSize: 13, fontFamily: "'Noto Sans KR', sans-serif" }}>
                        <span style={{ background: "#2a2a3a", color: "#9a8c7a", fontSize: 10, fontWeight: 700, padding: "2px 6px", borderRadius: 4, marginRight: 6 }}>{item.id}</span>
                        {item.name}
                      </span>
                      <span style={{ color: "#888", fontSize: 12 }}>{itemPct}%</span>
                    </div>
                    <div style={{ height: 6, borderRadius: 3, background: "#2a2a3a", overflow: "hidden" }}>
                      <div style={{ height: "100%", borderRadius: 3, width: itemPct + "%", background: "linear-gradient(90deg, #f0c27f, #fc5c7d)", transition: "width 0.4s ease" }} />
                    </div>
                  </div>
                );
              })}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
              {[
                { val: completeDays, label: "완료한 날", color: "#f0c27f" },
                { val: currentStreak, label: "연속 기도", color: "#fc5c7d" },
                { val: "Day " + (todayIndex + 1), label: "오늘", color: "#5c7cfc" },
                { val: TOTAL_DAYS - todayIndex - 1, label: "남은 날", color: "#6a9a6a" },
              ].map(function(s, i) { return (
                <div key={i} style={{ background: "#15141e", borderRadius: 16, border: "1px solid #2a2a3a", padding: 20, textAlign: "center" }}>
                  <div style={{ fontSize: 36, fontWeight: 900, color: s.color, fontFamily: "'Noto Serif KR', serif" }}>{s.val}</div>
                  <div style={{ color: "#888", fontSize: 13, marginTop: 4 }}>{s.label}</div>
                </div>
              ); })}
            </div>

            <div style={{ background: "#15141e", borderRadius: 20, border: "1px solid #2a2a3a", padding: 20 }}>
              <h3 style={{ color: "#e0d5c5", fontSize: 15, fontWeight: 700, marginBottom: 14, fontFamily: "'Noto Serif KR', serif" }}>100일 한눈에 보기</h3>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(10, 1fr)", gap: 4 }}>
                {Array.from({ length: TOTAL_DAYS }, function(_, idx) {
                  var hd = allData["day-" + idx]; var hc = 0;
                  var ht = TIME_SLOTS.length * checkItems.length;
                  if (hd && hd.checks) TIME_SLOTS.forEach(function(t) { checkItems.forEach(function(item) { if (hd.checks[t + "-" + item.id]) hc++; }); });
                  var hp = ht > 0 ? hc / ht : 0;
                  return (
                    <div key={idx} onClick={function() { setView("list"); setExpandedDay(idx); }}
                      title={"Day " + (idx + 1) + ": " + Math.round(hp * 100) + "%"}
                      style={{
                        aspectRatio: "1", borderRadius: 4, cursor: "pointer",
                        border: idx === todayIndex ? "2px solid #f0c27f" : "none",
                        background: hp === 1 ? "linear-gradient(135deg, #4a7a4a, #6a9a6a)"
                          : hp > 0 ? "rgba(240,194,127," + (0.2 + hp * 0.6) + ")"
                          : idx <= todayIndex ? "#2a2a3a" : "#1a1a2a",
                        transition: "all 0.2s",
                      }} />
                  );
                })}
              </div>
              <div style={{ display: "flex", gap: 12, marginTop: 12, justifyContent: "center", fontSize: 11, color: "#666" }}>
                {[["#2a2a3a", "미시작"], ["rgba(240,194,127,0.5)", "진행중"], ["#6a9a6a", "완료"]].map(function(pair) { return (
                  <span key={pair[1]} style={{ display: "flex", alignItems: "center", gap: 4 }}>
                    <span style={{ width: 10, height: 10, borderRadius: 2, background: pair[0], display: "inline-block" }} /> {pair[1]}
                  </span>
                ); })}
              </div>
            </div>

            <div style={{ marginTop: 24, textAlign: "center" }}>
              <button onClick={function() {
                if (window.confirm("정말 모든 데이터를 초기화하시겠습니까?\n이 작업은 되돌릴 수 없습니다.")) {
                  setAllData({}); localStorage.removeItem(STORAGE_KEY);
                }
              }} style={{
                padding: "12px 28px", borderRadius: 12, border: "1.5px solid #3a2020",
                background: "transparent", color: "#884444", fontSize: 13, fontWeight: 600,
                cursor: "pointer", fontFamily: "'Noto Sans KR', sans-serif",
              }}>전체 초기화</button>
            </div>
          </div>
        ) : (
          <div style={{ paddingTop: 16 }}>
            <input type="text" value={searchDay} onChange={function(e) { setSearchDay(e.target.value); }}
              placeholder="날짜 또는 Day 번호 검색 (예: 03/01, 7)"
              style={{
                width: "100%", padding: "12px 16px", borderRadius: 12,
                border: "1.5px solid #2a2a3a", background: "#15141e",
                color: "#e0d5c5", fontSize: 14, outline: "none",
                fontFamily: "'Noto Sans KR', sans-serif", marginBottom: 12,
              }} />

            <div style={{ display: "flex", gap: 8, marginBottom: 16, overflowX: "auto", paddingBottom: 4 }}>
              <button onClick={function() {
                setExpandedDay(todayIndex);
                setTimeout(function() { if (todayRef.current) todayRef.current.scrollIntoView({ behavior: "smooth", block: "center" }); }, 100);
              }} style={{
                padding: "8px 16px", borderRadius: 20, border: "none",
                background: "linear-gradient(135deg, #f0c27f, #fc5c7d)",
                color: "#fff", fontSize: 12, fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap", flexShrink: 0,
              }}>📍 오늘로 이동</button>
              {[1, 25, 50, 75, 100].map(function(d) { return (
                <button key={d} onClick={function() { setExpandedDay(d - 1); setSearchDay(String(d)); setTimeout(function() { setSearchDay(""); }, 100); }}
                  style={{
                    padding: "8px 14px", borderRadius: 20, border: "1px solid #2a2a3a",
                    background: "#15141e", color: "#888", fontSize: 12, fontWeight: 600,
                    cursor: "pointer", whiteSpace: "nowrap", flexShrink: 0,
                  }}>Day {d}</button>
              ); })}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {filteredDays.map(function(idx) { return (
                <div key={idx} ref={idx === todayIndex ? todayRef : null}>
                  <DayCard dayIndex={idx} data={allData["day-" + idx]}
                    checkItems={checkItems}
                    onToggle={handleToggle} onMemo={handleMemo}
                    isToday={idx === todayIndex} isExpanded={expandedDay === idx}
                    onExpand={function() { setExpandedDay(expandedDay === idx ? null : idx); }} />
                </div>
              ); })}
            </div>
            {filteredDays.length === 0 && (
              <div style={{ textAlign: "center", padding: 40, color: "#666", fontSize: 14 }}>검색 결과가 없습니다</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
