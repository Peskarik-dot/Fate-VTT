
import React, { useState } from 'react';
import { FateCharacter, FateAspect, FateTempAspect, FateStressTrack, FateConsequence, FateDiceResult, FateSkillSection } from '../types';
import { Icons } from '../constants';

interface Props {
  character: FateCharacter;
  onUpdate: (char: FateCharacter) => void;
  onRoll: (label: string, modifier: number, results: FateDiceResult[]) => void;
  isGM: boolean;
}

export const CharacterSheet: React.FC<Props> = ({ character, onUpdate, onRoll, isGM }) => {
  const [activeTab, setActiveTab] = useState<'ladder' | 'custom'>('ladder');
  const [rollModifier, setRollModifier] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [diceResults, setDiceResults] = useState<FateDiceResult[]>([0, 0, 0, 0]);
  const [showStressModal, setShowStressModal] = useState(false);
  const [showSkillModal, setShowSkillModal] = useState(false);
  const [showConsModal, setShowConsModal] = useState(false);
  const [newStressName, setNewStressName] = useState('');
  const [modalSkillValue, setModalSkillValue] = useState(0);

  const updateChar = (updates: Partial<FateCharacter>) => onUpdate({ ...character, ...updates });

  const handlePortraitUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          // Создаем холст для изменения размера
          const canvas = document.createElement('canvas');
          const MAX_SIZE = 400; // Ограничиваем размер для стабильности localStorage
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_SIZE) {
              height *= MAX_SIZE / width;
              width = MAX_SIZE;
            }
          } else {
            if (height > MAX_SIZE) {
              width *= MAX_SIZE / height;
              height = MAX_SIZE;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            // Сжимаем в JPEG (качество 0.7) для экономии места
            const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
            updateChar({ image: dataUrl });
          }
        };
        img.src = event.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  const rollFate = () => {
    setIsSpinning(true);
    setTimeout(() => {
      const results = Array.from({ length: 4 }, () => (Math.floor(Math.random() * 3) - 1)) as FateDiceResult[];
      setDiceResults(results);
      setIsSpinning(false);
      onRoll("Ручной бросок", rollModifier, results);
    }, 1200);
  };

  const renderPyramid = (section: 'skills' | 'customSkills') => {
    const data = character[section];
    const sortedRatings = Object.keys(data.counts).sort((a, b) => parseInt(b) - parseInt(a));
    
    if (section === 'customSkills' && sortedRatings.length === 0) return null;

    return (
      <div className="space-y-4">
        {sortedRatings.map(rating => {
          const count = data.counts[rating];
          return (
            <div key={rating} className="skill-row">
              <span className="skill-rating">{rating}</span>
              <div className="flex-1 flex flex-wrap gap-2">
                {Array.from({ length: count }).map((_, i) => {
                  const key = `${rating}_${i}`;
                  return (
                    <input
                      key={key}
                      className="skill-input"
                      value={data.inputs[key] || ''}
                      placeholder="Навык / Подход"
                      onChange={(e) => {
                        const newInputs = { ...data.inputs, [key]: e.target.value };
                        updateChar({ [section]: { ...data, inputs: newInputs } });
                      }}
                    />
                  );
                })}
              </div>
              <div className="flex gap-1 ml-auto">
                <button 
                  className="w-7 h-7 bg-[#dc3545] text-white rounded flex items-center justify-center font-bold"
                  onClick={() => {
                    const newCounts = { ...data.counts };
                    if (newCounts[rating] > 1) newCounts[rating]--;
                    else delete newCounts[rating];
                    updateChar({ [section]: { ...data, counts: newCounts } });
                  }}
                >−</button>
                <button 
                  className="w-7 h-7 bg-[#28a745] text-white rounded flex items-center justify-center font-bold"
                  onClick={() => {
                    const newCounts = { ...data.counts, [rating]: data.counts[rating] + 1 };
                    updateChar({ [section]: { ...data, counts: newCounts } });
                  }}
                >+</button>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="bg-[#24272d] border border-[#3a4a63] rounded-2xl p-6 lg:p-10 shadow-2xl space-y-8 animate-in fade-in duration-500">
      <h1 className="text-center text-[#4aa3ff] text-3xl font-bold uppercase tracking-widest">Лист персонажа FATE</h1>

      <header className="character-header">
        <div className="portrait shadow-xl">
          <img src={character.image || 'https://via.placeholder.com/200x250?text=Портрет'} alt="Портрет" />
          <label className="portrait-upload-btn">
            📁 Загрузить портрет
            <input type="file" accept="image/*" hidden onChange={handlePortraitUpload} />
          </label>
        </div>

        <div className="basic-info">
          <div className="info-fields">
            <input placeholder="Имя персонажа" value={character.name} onChange={e => updateChar({ name: e.target.value })} />
            <input placeholder="Концепция" value={character.concept} onChange={e => updateChar({ concept: e.target.value })} />
            <input placeholder="Проблема" value={character.trouble} onChange={e => updateChar({ trouble: e.target.value })} />
          </div>

          <div className="fate-points shadow-inner">
            <label>Fate Points</label>
            <div className="fate-points-counter">
              <button onClick={() => updateChar({ fatePoints: Math.max(0, character.fatePoints - 1) })}>−</button>
              <span className={`text-3xl font-black mx-2 ${character.fatePoints === 0 ? 'text-red-500' : 'text-[#4aa3ff]'}`}>{character.fatePoints}</span>
              <button onClick={() => updateChar({ fatePoints: character.fatePoints + 1 })}>+</button>
            </div>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        <div className="space-y-8">
          <section className="bg-[#1f2228] p-5 rounded-xl border border-[#3a4a63]">
            <h2 className="text-[#4aa3ff] font-bold text-xl mb-4">Аспекты и Ситуация</h2>
            <div className="space-y-4">
              <div className="bg-[#1a1d23] p-4 rounded-xl border border-[#3a4a63]">
                <h3 className="text-center text-[#4aa3ff] text-xs font-bold uppercase mb-4">Постоянные аспекты</h3>
                <div className="space-y-2">
                  {character.aspects.map((aspect, idx) => (
                    <div key={aspect.id} className="flex gap-2">
                      <input className="flex-1 text-sm bg-[#15181d] border border-[#3a4a63] rounded p-2 text-white" value={aspect.value} placeholder="Аспект..." onChange={e => {
                        const newA = [...character.aspects];
                        newA[idx].value = e.target.value;
                        updateChar({ aspects: newA });
                      }} />
                      <button className="bg-red-900/40 text-red-500 px-3 rounded hover:bg-red-600 hover:text-white transition" onClick={() => updateChar({ aspects: character.aspects.filter(a => a.id !== aspect.id) })}>✖</button>
                    </div>
                  ))}
                  <button className="w-full py-2 bg-[#3a4a63]/30 text-[#4aa3ff] rounded-lg text-xs font-bold border border-dashed border-[#3a4a63] mt-2" onClick={() => updateChar({ aspects: [...character.aspects, { id: Math.random().toString(), value: '' }] })}>Добавить аспект</button>
                </div>
              </div>

              <div className="bg-[#1a1d23] p-4 rounded-xl border border-[#3a4a63]">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-[#4aa3ff] text-xs font-bold uppercase">Временные аспекты</h3>
                  <span className="text-[#4aa3ff] text-xs font-bold uppercase">Призывы</span>
                </div>
                <div className="space-y-2">
                  {character.tempAspects.map((aspect, idx) => (
                    <div key={aspect.id} className="flex gap-2 items-center">
                      <input className="flex-1 text-sm bg-[#15181d] border border-[#3a4a63] rounded p-2 text-white" value={aspect.name} placeholder="Ситуативный аспект" onChange={e => {
                        const newT = [...character.tempAspects];
                        newT[idx].name = e.target.value;
                        updateChar({ tempAspects: newT });
                      }} />
                      <div className="invoke-counter shadow-inner">
                        <button className="invoke-btn" onClick={() => {
                          const newT = [...character.tempAspects];
                          newT[idx].invokes = Math.max(0, newT[idx].invokes - 1);
                          updateChar({ tempAspects: newT });
                        }}>−</button>
                        <span className="invoke-val">{aspect.invokes}</span>
                        <button className="invoke-btn" onClick={() => {
                          const newT = [...character.tempAspects];
                          newT[idx].invokes++;
                          updateChar({ tempAspects: newT });
                        }}>+</button>
                      </div>
                      <button className="bg-red-900/40 text-red-500 px-3 rounded hover:bg-red-600 hover:text-white transition h-9" onClick={() => updateChar({ tempAspects: character.tempAspects.filter(a => a.id !== aspect.id) })}>✖</button>
                    </div>
                  ))}
                  <button className="w-full py-2 bg-[#3a4a63]/30 text-[#4aa3ff] rounded-lg text-xs font-bold border border-dashed border-[#3a4a63] mt-2" onClick={() => updateChar({ tempAspects: [...character.tempAspects, { id: Math.random().toString(), name: '', invokes: 1 }] })}>Добавить ситуационный</button>
                </div>
              </div>
            </div>
          </section>

          <section className="bg-[#1f2228] p-5 rounded-xl border border-[#3a4a63]">
            <h2 className="text-[#4aa3ff] font-bold text-xl mb-4">Навыки / Подходы</h2>
            <div className="tabs">
              <button className={`tab-btn ${activeTab === 'ladder' ? 'active' : ''}`} onClick={() => setActiveTab('ladder')}>Навыки / Подходы</button>
              <button className={`tab-btn ${activeTab === 'custom' ? 'active' : ''}`} onClick={() => setActiveTab('custom')}>Кастом</button>
            </div>
            {activeTab === 'ladder' ? (
              <div className="space-y-6">
                {renderPyramid('skills')}
                <div className="pt-4 border-t border-[#3a4a63]/50 flex justify-center">
                  <button className="bg-[#17a2b8] text-white px-6 py-2 rounded-lg font-bold text-xs" onClick={() => {
                    const r = prompt("Рейтинг (+1, 0, -1...):", "+1");
                    if (r) {
                      const newSkills = { ...character.skills, counts: { ...character.skills.counts, [r]: (character.skills.counts[r] || 0) + 1 } };
                      updateChar({ skills: newSkills });
                    }
                  }}>Добавить Навык/Подход.</button>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {renderPyramid('customSkills')}
                <div className="pt-4 border-t border-[#3a4a63]/50 flex justify-center gap-2">
                  <button className="bg-[#17a2b8] text-white px-4 py-2 rounded-lg font-bold text-xs" onClick={() => setShowSkillModal(true)}>+ Добавить строку</button>
                  <button className="bg-[#6c757d] text-white px-4 py-2 rounded-lg font-bold text-xs" onClick={() => { if(confirm("Очистить кастом?")) updateChar({ customSkills: { counts: {}, inputs: {} } }); }}>Очистить</button>
                </div>
              </div>
            )}
          </section>

          <section className="bg-[#1f2228] p-5 rounded-xl border border-[#3a4a63]">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-[#4aa3ff] font-bold text-xl">Трюки</h2>
              <button className="text-[#4aa3ff]" onClick={() => updateChar({ stunts: [...character.stunts, { id: Math.random().toString(), value: '' }] })}><Icons.Plus /></button>
            </div>
            <div className="space-y-2">
              {character.stunts.map((stunt, idx) => (
                <div key={stunt.id} className="flex gap-2">
                  <textarea className="flex-1 bg-[#15181d] border border-[#3a4a63] rounded p-3 text-sm text-[#e6e9ef] min-h-[60px]" value={stunt.value} placeholder="Описание трюка" onChange={e => {
                    const newS = [...character.stunts];
                    newS[idx].value = e.target.value;
                    updateChar({ stunts: newS });
                  }} />
                  <button className="bg-red-900/40 text-red-500 px-3 rounded hover:bg-red-600 hover:text-white transition" onClick={() => updateChar({ stunts: character.stunts.filter(s => s.id !== stunt.id) })}>✖</button>
                </div>
              ))}
              <button className="w-full py-2 bg-[#3a4a63]/30 text-[#4aa3ff] rounded-lg text-xs font-bold border border-dashed border-[#3a4a63] mt-2" onClick={() => updateChar({ stunts: [...character.stunts, { id: Math.random().toString(), value: '' }] })}>Добавить трюк</button>
            </div>
          </section>
        </div>

        <div className="space-y-8">
          <section className="bg-[#1f2228] p-5 rounded-xl border border-[#3a4a63]">
            <h2 className="text-[#4aa3ff] font-bold text-xl mb-4">Дополнительно</h2>
            <textarea className="w-full bg-[#15181d] border border-[#3a4a63] rounded p-4 text-sm min-h-[150px]" value={character.extras} placeholder="Инвентарь, заметки..." onChange={e => updateChar({ extras: e.target.value })} />
          </section>

          <section className="bg-[#1f2228] p-5 rounded-xl border border-[#3a4a63]">
            <h2 className="text-[#4aa3ff] font-bold text-xl mb-4">Стресс и последствия</h2>
            <div className="space-y-8">
              <div className="bg-[#1a1d23] p-5 rounded-xl border border-[#3a4a63] shadow-inner">
                <h3 className="text-center text-[#4aa3ff] text-xs font-bold uppercase mb-4">Стресс</h3>
                {character.stress.map((track, idx) => (
                  <div key={track.id} className="pb-4 mb-4 border-b border-white/5 last:border-0 last:pb-0 last:mb-0">
                    <div className="flex justify-between items-center mb-2">
                      <strong className="text-sm font-bold text-[#e6e9ef]">{track.name}</strong>
                      <div className="flex gap-1">
                        <button className="w-6 h-6 bg-[#3a4a63] text-white rounded text-xs hover:bg-[#4aa3ff] transition" onClick={() => {
                          const newS = [...character.stress];
                          newS[idx].values = newS[idx].values.map(() => false);
                          updateChar({ stress: newS });
                        }}>↺</button>
                        {track.canDelete && <button className="w-6 h-6 bg-red-900/40 text-red-500 rounded text-xs hover:bg-red-600 hover:text-white transition" onClick={() => updateChar({ stress: character.stress.filter(s => s.id !== track.id) })}>✖</button>}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2 mb-3">
                      {track.values.map((checked, ci) => (
                        <div key={ci} className={`stress-cell shadow-md flex items-center justify-center font-bold text-[10px] ${checked ? 'checked text-white' : 'text-[#3a4a63]'}`} onClick={() => {
                          const newS = [...character.stress];
                          const vals = [...newS[idx].values];
                          const isTip = vals[ci] && (ci === vals.length - 1 || !vals[ci+1]);
                          if (isTip) vals[ci] = false;
                          else {
                            for(let k=0; k<=ci; k++) vals[k] = true;
                            for(let k=ci+1; k<vals.length; k++) vals[k] = false;
                          }
                          newS[idx].values = vals;
                          updateChar({ stress: newS });
                        }}>{ci+1}</div>
                      ))}
                    </div>
                    <div className="flex gap-1">
                      <button className="flex-1 bg-[#3a4a63]/40 border border-[#3a4a63] text-[#4aa3ff] font-bold py-1 rounded" onClick={() => {
                        const newS = [...character.stress];
                        if (newS[idx].count > 1) {
                          newS[idx].count--;
                          newS[idx].values.pop();
                          updateChar({ stress: newS });
                        }
                      }}>−</button>
                      <button className="flex-1 bg-[#3a4a63]/40 border border-[#3a4a63] text-[#4aa3ff] font-bold py-1 rounded" onClick={() => {
                        const newS = [...character.stress];
                        if (newS[idx].count < 10) {
                          newS[idx].count++;
                          newS[idx].values.push(false);
                          updateChar({ stress: newS });
                        }
                      }}>+</button>
                    </div>
                  </div>
                ))}
                <button className="w-full py-2 bg-[#3a4a63]/30 text-[#4aa3ff] rounded-lg text-xs font-bold border border-dashed border-[#3a4a63] mt-4" onClick={() => setShowStressModal(true)}>+ Своя шкала</button>
              </div>

              <div className="bg-[#1a1d23] p-5 rounded-xl border border-[#3a4a63] shadow-inner">
                <h3 className="text-center text-[#4aa3ff] text-xs font-bold uppercase mb-4">Последствия</h3>
                <div className="space-y-3">
                  {character.consequences.map((cons, idx) => (
                    <div key={cons.id} className="flex items-center group">
                      <div className="cons-badge-label min-w-[70px] text-center">{cons.label}</div>
                      <div className="cons-badge-value">{cons.value}</div>
                      <input className="flex-1 ml-2 bg-[#15181d] border border-[#3a4a63] rounded-r p-2 text-sm italic" value={cons.text} placeholder="Описание" onChange={e => {
                        const newC = [...character.consequences];
                        newC[idx].text = e.target.value;
                        updateChar({ consequences: newC });
                      }} />
                      <button className="ml-2 text-red-500 opacity-0 group-hover:opacity-100 transition" onClick={() => updateChar({ consequences: character.consequences.filter(c => c.id !== cons.id) })}>✖</button>
                    </div>
                  ))}
                  <button className="w-full py-2 bg-[#3a4a63]/30 text-[#4aa3ff] rounded-lg text-xs font-bold border border-dashed border-[#3a4a63] mt-2" onClick={() => setShowConsModal(true)}>Добавить последствие</button>
                </div>
              </div>
            </div>
          </section>

          <section className="bg-[#1f2228] p-6 rounded-xl border border-[#3a4a63] shadow-lg">
            <h2 className="text-[#4aa3ff] font-bold text-xl mb-6">Бросок FATE</h2>
            <div className="flex justify-center gap-4 mb-8">
              {diceResults.map((r, i) => (
                <div key={i} className={`fate-die ${isSpinning ? 'spinning' : ''}`}>
                  <div className={`face front ${r === 1 ? 'plus' : r === -1 ? 'minus' : ''}`}>{r === 1 ? '+' : r === -1 ? '−' : ' '}</div>
                  <div className={`face back ${r === 1 ? 'plus' : r === -1 ? 'minus' : ''}`}>{r === 1 ? '+' : r === -1 ? '−' : ' '}</div>
                  <div className={`face left ${r === 1 ? 'plus' : r === -1 ? 'minus' : ''}`}>{r === 1 ? '+' : r === -1 ? '−' : ' '}</div>
                  <div className={`face right ${r === 1 ? 'plus' : r === -1 ? 'minus' : ''}`}>{r === 1 ? '+' : r === -1 ? '−' : ' '}</div>
                  <div className={`face top ${r === 1 ? 'plus' : r === -1 ? 'minus' : ''}`}>{r === 1 ? '+' : r === -1 ? '−' : ' '}</div>
                  <div className={`face bottom ${r === 1 ? 'plus' : r === -1 ? 'minus' : ''}`}>{r === 1 ? '+' : r === -1 ? '−' : ' '}</div>
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-8">
              <div className="flex flex-col items-center bg-[#15181d] px-4 py-2 rounded-xl border border-[#3a4a63] gap-1 shadow-inner">
                <span className="text-[10px] font-bold text-[#9aa4b2] uppercase">Модификатор</span>
                <div className="flex items-center gap-4">
                  <button className="w-7 h-7 bg-[#3a4a63] text-white rounded font-bold hover:bg-[#4aa3ff] transition" onClick={() => setRollModifier(m => m - 1)}>−</button>
                  <span className="text-xl font-black text-[#4aa3ff] min-w-[30px] text-center">{rollModifier >= 0 ? '+' : ''}{rollModifier}</span>
                  <button className="w-7 h-7 bg-[#3a4a63] text-white rounded font-bold hover:bg-[#4aa3ff] transition" onClick={() => setRollModifier(m => m + 1)}>+</button>
                </div>
              </div>
              <button disabled={isSpinning} onClick={rollFate} className="btn-fate px-12 py-4 font-bold text-lg shadow-xl shadow-[#4aa3ff]/20 disabled:opacity-50">🎲 Бросить 4F</button>
            </div>
          </section>
        </div>
      </div>

      {/* MODALS */}
      {showStressModal && (
        <div className="modal-overlay">
          <div className="modal-card">
            <h3>Новая шкала стресса</h3>
            <input className="modal-input" placeholder="Название (например: Мана)" value={newStressName} onChange={e => setNewStressName(e.target.value)} autoFocus />
            <div className="modal-buttons">
              <button className="cancel-btn rounded-lg text-white" onClick={() => setShowStressModal(false)}>Отменить</button>
              <button className="confirm-btn rounded-lg text-white font-bold" onClick={() => {
                if (newStressName) {
                  updateChar({ stress: [...character.stress, { id: Math.random().toString(), name: newStressName, count: 2, values: [false, false], canDelete: true }] });
                  setShowStressModal(false);
                  setNewStressName('');
                }
              }}>Добавить</button>
            </div>
          </div>
        </div>
      )}

      {showSkillModal && (
        <div className="modal-overlay">
          <div className="modal-card">
            <h3>Рейтинг навыка</h3>
            <div className="flex justify-center items-center gap-8 my-6">
              <button className="w-12 h-12 rounded-full border border-[#3a4a63] text-2xl flex items-center justify-center bg-[#3a4a63] text-white" onClick={() => setModalSkillValue(v => Math.max(-4, v - 1))}>−</button>
              <span className="text-5xl font-black text-[#4aa3ff] min-w-[100px] text-center">{modalSkillValue >= 0 ? '+' : ''}{modalSkillValue}</span>
              <button className="w-12 h-12 rounded-full border border-[#3a4a63] text-2xl flex items-center justify-center bg-[#3a4a63] text-white" onClick={() => setModalSkillValue(v => Math.min(8, v + 1))}>+</button>
            </div>
            <div className="modal-buttons">
              <button className="cancel-btn rounded-lg text-white" onClick={() => setShowSkillModal(false)}>Отменить</button>
              <button className="confirm-btn rounded-lg text-white font-bold" onClick={() => {
                const r = (modalSkillValue >= 0 ? '+' : '') + modalSkillValue;
                const newC = { ...character.customSkills, counts: { ...character.customSkills.counts, [r]: (character.customSkills.counts[r] || 0) + 1 } };
                updateChar({ customSkills: newC });
                setShowSkillModal(false);
              }}>Добавить</button>
            </div>
          </div>
        </div>
      )}

      {showConsModal && (
        <div className="modal-overlay">
          <div className="modal-card max-w-sm">
            <h3>Выберите тип последствия</h3>
            <div className="grid grid-cols-2 gap-3 mt-4">
              {[
                { l: 'Лёгкое', v: -2 },
                { l: 'Среднее', v: -4 },
                { l: 'Тяжёлое', v: -6 },
                { l: 'Экстрим', v: -8 }
              ].map(t => (
                <button key={t.l} className="flex flex-col items-center p-4 bg-[#1a1d23] border border-[#3a4a63] rounded-xl hover:border-[#4aa3ff] transition group" onClick={() => {
                  updateChar({ consequences: [...character.consequences, { id: Math.random().toString(), label: t.l, value: t.v, text: '' }] });
                  setShowConsModal(false);
                }}>
                  <span className="font-bold text-sm text-white">{t.l}</span>
                  <span className="text-xl font-black text-red-500 group-hover:scale-110 transition">{t.v}</span>
                </button>
              ))}
            </div>
            <button className="mt-4 py-2 bg-[#444] rounded-lg text-white" onClick={() => setShowConsModal(false)}>Отмена</button>
          </div>
        </div>
      )}
    </div>
  );
};
