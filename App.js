import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Lightbulb, Info, Settings, MousePointer2, MoveHorizontal } from 'lucide-react';

export default function LightReflectionSim() {
  const [angle, setAngle] = useState(45); // 입사각 (0 ~ 85도)
  const [isDragging, setIsDragging] = useState(false);
  const [showNormal, setShowNormal] = useState(true); // 법선 표시 여부
  const [showProtractor, setShowProtractor] = useState(true); // 각도기 표시 여부
  const [showLabels, setShowLabels] = useState(true); // 텍스트 레이블 표시 여부

  const svgRef = useRef(null);

  // 시뮬레이션 캔버스 상수
  const VIEW_WIDTH = 600;
  const VIEW_HEIGHT = 450;
  const OX = VIEW_WIDTH / 2; // 원점 X (거울 중앙)
  const OY = VIEW_HEIGHT - 100; // 원점 Y (거울 표면)
  const R = 250; // 빛의 길이

  // 각도를 라디안으로 변환하고 좌표를 계산하는 헬퍼 함수
  const getPoint = useCallback((angleDegree, isReflected = false) => {
    const rad = angleDegree * (Math.PI / 180);
    const sign = isReflected ? 1 : -1;
    return {
      x: OX + sign * R * Math.sin(rad),
      y: OY - R * Math.cos(rad)
    };
  }, [OX, OY, R]);

  const incidentPoint = getPoint(angle, false);
  const reflectedPoint = getPoint(angle, true);

  // 마우스/터치 드래그 이벤트 핸들러
  const handlePointerDown = (e) => {
    setIsDragging(true);
    e.target.setPointerCapture(e.pointerId);
    updateAngleFromEvent(e);
  };

  const handlePointerMove = (e) => {
    if (!isDragging) return;
    updateAngleFromEvent(e);
  };

  const handlePointerUp = (e) => {
    setIsDragging(false);
    e.target.releasePointerCapture(e.pointerId);
  };

  const updateAngleFromEvent = (e) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const scaleX = VIEW_WIDTH / rect.width;
    const scaleY = VIEW_HEIGHT / rect.height;
    
    const clientX = e.clientX ?? e.touches?.[0]?.clientX;
    const clientY = e.clientY ?? e.touches?.[0]?.clientY;
    
    if (clientX === undefined || clientY === undefined) return;

    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;

    // 입사광선은 왼쪽에서 오도록 제한
    let dx = OX - x; 
    let dy = OY - y;
    
    // 거울 아래로 내려가지 않도록 제한
    if (dy < 20) dy = 20; 
    // 빛이 오른쪽에서 오지 않도록 제한 (항상 왼쪽에서 입사)
    if (dx < 0) dx = 0;

    let newAngle = Math.atan2(dx, dy) * (180 / Math.PI);
    
    // 각도 범위 제한 (0도 ~ 85도)
    if (newAngle < 0) newAngle = 0;
    if (newAngle > 85) newAngle = 85;

    setAngle(Math.round(newAngle));
  };

  // 각도기 눈금 생성
  const protractorTicks = [];
  for (let i = -90; i <= 90; i += 10) {
    const isMajor = i % 30 === 0;
    const tickLen = isMajor ? 15 : 8;
    const rad = Math.abs(i) * (Math.PI / 180);
    const sign = i > 0 ? 1 : -1;
    
    const x1 = OX + sign * 200 * Math.sin(rad);
    const y1 = OY - 200 * Math.cos(rad);
    const x2 = OX + sign * (200 - tickLen) * Math.sin(rad);
    const y2 = OY - (200 - tickLen) * Math.cos(rad);
    
    let textObj = null;
    if (isMajor) {
      const tx = OX + sign * (200 - 30) * Math.sin(rad);
      const ty = OY - (200 - 30) * Math.cos(rad);
      textObj = (
        <text x={tx} y={ty} fill="rgba(255,255,255,0.5)" fontSize="12" textAnchor="middle" dominantBaseline="middle" key={`text-${i}`}>
          {Math.abs(i)}°
        </text>
      );
    }

    protractorTicks.push(
      <g key={`tick-${i}`}>
        <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="rgba(255,255,255,0.3)" strokeWidth={isMajor ? 2 : 1} />
        {textObj}
      </g>
    );
  }

  // 호(Arc) 그리기 헬퍼
  const getArcPath = (radius, startAngle, endAngle, isReflected) => {
    const startRad = startAngle * (Math.PI / 180);
    const endRad = endAngle * (Math.PI / 180);
    const sign = isReflected ? 1 : -1;

    const startX = OX + sign * radius * Math.sin(startRad);
    const startY = OY - radius * Math.cos(startRad);
    
    const endX = OX + sign * radius * Math.sin(endRad);
    const endY = OY - radius * Math.cos(endRad);

    const sweepFlag = isReflected ? 1 : 0;
    return `M ${startX} ${startY} A ${radius} ${radius} 0 0 ${sweepFlag} ${endX} ${endY}`;
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8 font-sans text-slate-800">
      <div className="max-w-6xl mx-auto space-y-6">
        
        {/* 헤더 섹션 */}
        <header className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center">
              <Lightbulb size={28} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-800 tracking-tight">빛의 반사 법칙 실험</h1>
              <p className="text-slate-500 text-sm">입사각과 반사각의 관계를 직접 조작하며 알아보세요.</p>
            </div>
          </div>
          <div className="flex bg-amber-50 text-amber-700 px-4 py-2 rounded-lg text-sm font-medium items-center gap-2">
            <MousePointer2 size={16} />
            <span>레이저를 드래그해서 움직여보세요!</span>
          </div>
        </header>

        {/* 메인 콘텐츠 그리드 */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* 시뮬레이션 캔버스 (왼쪽 2칸) */}
          <div className="lg:col-span-2 bg-slate-900 rounded-2xl shadow-lg overflow-hidden relative border-4 border-slate-800 touch-none">
            <svg 
              ref={svgRef}
              viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`} 
              className="w-full h-auto cursor-pointer"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
              style={{ touchAction: 'none' }}
            >
              <defs>
                {/* 빛나는 효과 필터 */}
                <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
                  <feGaussianBlur stdDeviation="3" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
                
                {/* 거울 뒷면 빗금 패턴 */}
                <pattern id="hatch" width="10" height="10" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
                  <line x1="0" y1="0" x2="0" y2="10" stroke="#475569" strokeWidth="2" />
                </pattern>

                {/* 화살표 마커 (입사광선) */}
                <marker id="arrow-in" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="#ef4444" />
                </marker>
                
                {/* 화살표 마커 (반사광선) */}
                <marker id="arrow-out" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="#ef4444" />
                </marker>
              </defs>

              {/* 배경 그리드 (장식용) */}
              <g opacity="0.1">
                {Array.from({ length: Math.floor(VIEW_WIDTH / 50) + 1 }).map((_, i) => (
                  <line key={`v-${i}`} x1={i * 50} y1="0" x2={i * 50} y2={VIEW_HEIGHT} stroke="#ffffff" strokeWidth="1" />
                ))}
                {Array.from({ length: Math.floor(VIEW_HEIGHT / 50) + 1 }).map((_, i) => (
                  <line key={`h-${i}`} x1="0" y1={i * 50} x2={VIEW_WIDTH} y2={i * 50} stroke="#ffffff" strokeWidth="1" />
                ))}
              </g>

              {/* 거울 표면 */}
              <rect x="50" y={OY} width={VIEW_WIDTH - 100} height="20" fill="url(#hatch)" />
              <line x1="50" y1={OY} x2={VIEW_WIDTH - 50} y2={OY} stroke="#94a3b8" strokeWidth="6" strokeLinecap="round" />
              {showLabels && (
                <text x={VIEW_WIDTH - 60} y={OY + 25} fill="#94a3b8" fontSize="14" fontWeight="bold" textAnchor="end">거울면 (반사면)</text>
              )}

              {/* 각도기 */}
              {showProtractor && (
                <g>
                  <path d={`M ${OX - 200} ${OY} A 200 200 0 0 1 ${OX + 200} ${OY}`} fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="2" />
                  <path d={`M ${OX - 100} ${OY} A 100 100 0 0 1 ${OX + 100} ${OY}`} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
                  {protractorTicks}
                </g>
              )}

              {/* 법선 (Normal Line) */}
              {showNormal && (
                <g>
                  <line x1={OX} y1={OY} x2={OX} y2="50" stroke="#cbd5e1" strokeWidth="2" strokeDasharray="8,6" />
                  {showLabels && (
                    <text x={OX} y="40" fill="#cbd5e1" fontSize="16" fontWeight="bold" textAnchor="middle">법선</text>
                  )}
                </g>
              )}

              {/* 각도 표시 호 (Arcs) */}
              {showNormal && angle > 5 && (
                <g>
                  {/* 입사각 호 */}
                  <path d={getArcPath(60, 0, angle, false)} fill="none" stroke="#3b82f6" strokeWidth="3" />
                  {/* 반사각 호 */}
                  <path d={getArcPath(60, 0, angle, true)} fill="none" stroke="#10b981" strokeWidth="3" />
                  
                  {/* 각도 텍스트 */}
                  {showLabels && (
                    <>
                      <text x={OX - 40 * Math.sin((angle/2) * Math.PI / 180) - 20} y={OY - 40 * Math.cos((angle/2) * Math.PI / 180) - 10} fill="#60a5fa" fontSize="16" fontWeight="bold" textAnchor="middle">
                        입사각
                      </text>
                      <text x={OX + 40 * Math.sin((angle/2) * Math.PI / 180) + 20} y={OY - 40 * Math.cos((angle/2) * Math.PI / 180) - 10} fill="#34d399" fontSize="16" fontWeight="bold" textAnchor="middle">
                        반사각
                      </text>
                    </>
                  )}
                </g>
              )}

              {/* 입사광선 */}
              <line 
                x1={incidentPoint.x} y1={incidentPoint.y} 
                x2={OX - (OX - incidentPoint.x)*0.1} y2={OY - (OY - incidentPoint.y)*0.1} // 화살표 위치 조정을 위해 끝점을 약간 줄임
                stroke="#ef4444" strokeWidth="4" filter="url(#glow)" 
                markerEnd="url(#arrow-in)"
              />
              <line x1={incidentPoint.x} y1={incidentPoint.y} x2={OX} y2={OY} stroke="#ef4444" strokeWidth="4" />

              {/* 반사광선 */}
              <line 
                x1={OX} y1={OY} 
                x2={OX + (reflectedPoint.x - OX)*0.6} y2={OY + (reflectedPoint.y - OY)*0.6} 
                stroke="#ef4444" strokeWidth="4" filter="url(#glow)" 
                markerEnd="url(#arrow-out)"
              />
              <line x1={OX} y1={OY} x2={reflectedPoint.x} y2={reflectedPoint.y} stroke="#ef4444" strokeWidth="4" filter="url(#glow)" />

              {/* 광원 레이블 */}
              {showLabels && (
                <>
                  <text x={incidentPoint.x - 20} y={incidentPoint.y - 30} fill="#f87171" fontSize="16" fontWeight="bold" textAnchor="middle">입사광선</text>
                  <text x={reflectedPoint.x + 20} y={reflectedPoint.y - 30} fill="#f87171" fontSize="16" fontWeight="bold" textAnchor="middle">반사광선</text>
                </>
              )}

              {/* 레이저 포인터 기기 (광원) */}
              <g transform={`translate(${incidentPoint.x}, ${incidentPoint.y}) rotate(${90 - angle})`}>
                <rect x="-25" y="-15" width="50" height="30" rx="8" fill="#334155" />
                <rect x="25" y="-5" width="8" height="10" rx="2" fill="#94a3b8" />
                <circle cx="-10" cy="0" r="4" fill="#ef4444" filter="url(#glow)" />
              </g>

              {/* 인터랙티브 힌트 텍스트 (조작 중이 아닐 때만 약간 표시) */}
              {!isDragging && (
                 <g transform={`translate(${incidentPoint.x - 70}, ${incidentPoint.y + 30})`}>
                    <rect x="-5" y="-15" width="140" height="26" rx="4" fill="rgba(255,255,255,0.9)" />
                    <text x="65" y="2" fill="#0f172a" fontSize="12" fontWeight="bold" textAnchor="middle">
                      ↖ 포인터를 잡아끄세요
                    </text>
                 </g>
              )}
            </svg>
          </div>

          {/* 컨트롤 및 설명 패널 (오른쪽 1칸) */}
          <div className="flex flex-col gap-6">
            
            {/* 각도 디스플레이 */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 flex justify-between items-center text-center">
               <div className="flex-1">
                 <p className="text-slate-500 text-sm font-medium mb-1">입사각</p>
                 <p className="text-4xl font-black text-blue-600">{angle}°</p>
               </div>
               <div className="text-slate-300 px-2">
                 <MoveHorizontal size={32} />
               </div>
               <div className="flex-1">
                 <p className="text-slate-500 text-sm font-medium mb-1">반사각</p>
                 <p className="text-4xl font-black text-emerald-500">{angle}°</p>
               </div>
            </div>

            {/* 조작 컨트롤 */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 space-y-5">
              <div className="flex items-center gap-2 mb-2">
                <Settings size={20} className="text-slate-400" />
                <h2 className="text-lg font-bold">실험 설정</h2>
              </div>
              
              <div className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm font-medium">
                    <span>입사각 조절기</span>
                    <span className="text-blue-600">{angle}°</span>
                  </div>
                  <input 
                    type="range" 
                    min="0" max="85" 
                    value={angle} 
                    onChange={(e) => setAngle(Number(e.target.value))}
                    className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                  />
                </div>

                <div className="space-y-3 pt-4 border-t border-slate-100">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input type="checkbox" checked={showNormal} onChange={(e) => setShowNormal(e.target.checked)} className="w-5 h-5 rounded text-blue-600 focus:ring-blue-500" />
                    <span className="text-slate-700 font-medium">법선 표시하기</span>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input type="checkbox" checked={showProtractor} onChange={(e) => setShowProtractor(e.target.checked)} className="w-5 h-5 rounded text-blue-600 focus:ring-blue-500" />
                    <span className="text-slate-700 font-medium">각도기 눈금 표시하기</span>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input type="checkbox" checked={showLabels} onChange={(e) => setShowLabels(e.target.checked)} className="w-5 h-5 rounded text-blue-600 focus:ring-blue-500" />
                    <span className="text-slate-700 font-medium">이름표(레이블) 표시하기</span>
                  </label>
                </div>
              </div>
            </div>

            {/* 학습 내용 요약 */}
            <div className="bg-blue-50 rounded-2xl p-6 shadow-sm border border-blue-100 flex-1">
              <div className="flex items-center gap-2 mb-4 text-blue-800">
                <Info size={20} />
                <h2 className="text-lg font-bold">핵심 개념 정리</h2>
              </div>
              <ul className="space-y-3 text-sm text-blue-900 leading-relaxed">
                <li>
                  <span className="font-bold bg-white px-1.5 py-0.5 rounded text-blue-700 mr-1 shadow-sm">법선</span>
                  거울면에 수직으로 세운 가상의 선입니다.
                </li>
                <li>
                  <span className="font-bold bg-white px-1.5 py-0.5 rounded text-blue-700 mr-1 shadow-sm">입사각</span>
                  들어오는 빛(입사광선)과 법선이 이루는 각도입니다.
                </li>
                <li>
                  <span className="font-bold bg-white px-1.5 py-0.5 rounded text-blue-700 mr-1 shadow-sm">반사각</span>
                  튕겨나가는 빛(반사광선)과 법선이 이루는 각도입니다.
                </li>
                <li className="pt-3 mt-3 border-t border-blue-200">
                  💡 <strong className="text-base text-blue-700">반사의 법칙:</strong> 빛이 거울면에서 반사될 때, 
                  <span className="bg-yellow-200 px-1 rounded mx-1">입사각과 반사각의 크기는 항상 같습니다.</span>
                </li>
              </ul>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
