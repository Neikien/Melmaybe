'use client';

import { useState, useEffect, useCallback } from 'react';

export default function DiceGuessGamePage() {
  const INITIAL_BALANCE = 2000;

  const [balance, setBalance] = useState(INITIAL_BALANCE);
  const [betAmount, setBetAmount] = useState(200);
  const [dice, setDice] = useState([1, 1, 1]);
  const [revealed, setRevealed] = useState([false, false, false]);
  const [selectedChoice, setSelectedChoice] = useState(null); // 'KHONG_TO_LAM' | 'MID_10_11' | 'TO_LAM' | null
  const [lockedBet, setLockedBet] = useState(0);
  const [lastResult, setLastResult] = useState(null);
  const [history, setHistory] = useState([]);

  const rollOneDie = useCallback(() => {
    if (typeof window !== 'undefined' && window.crypto) {
      const array = new Uint32Array(1);
      window.crypto.getRandomValues(array);
      return (array[0] % 6) + 1;
    }
    return Math.floor(Math.random() * 6) + 1;
  }, []);

  const rollThreeDice = useCallback(() => {
    return [rollOneDie(), rollOneDie(), rollOneDie()];
  }, [rollOneDie]);

  const formatMoney = (amount) => {
    if (amount === 0) return '0 đ';
    if (!Number.isFinite(amount)) return 'Vô cực đ';

    if (Math.abs(amount) >= 1e9) {
      const exponent = Math.floor(Math.log10(Math.abs(amount)));
      const mantissa = amount / Math.pow(10, exponent);
      const formattedMantissa = mantissa.toFixed(2).replace('.', ',');
      return `${formattedMantissa} × 10^${exponent} đ`;
    }

    return Math.round(amount).toLocaleString('vi-VN') + ' đ';
  };

  useEffect(() => {
    setDice(rollThreeDice());
    setRevealed([false, false, false]);
  }, [rollThreeDice]);

  const isOutOfMoney = balance <= 0 && !selectedChoice;
  const allRevealed = revealed[0] && revealed[1] && revealed[2];
  const isBettingPhase = selectedChoice === null && !allRevealed;
  const isRevealingPhase = selectedChoice !== null && !allRevealed;

  const diceSum = dice[0] + dice[1] + dice[2];
  const revealedSum = dice.reduce((acc, val, idx) => (revealed[idx] ? acc + val : acc), 0);

  const CHOICE_CONFIG = {
    KHONG_TO_LAM: {
      label: 'Không to lắm (3–10)',
      multiplier: 2,
      checkWin: (sum) => sum >= 3 && sum <= 10,
    },
    MID_10_11: {
      label: 'Cửa giữa (10–11)',
      multiplier: 4,
      checkWin: (sum) => sum === 10 || sum === 11,
    },
    TO_LAM: {
      label: 'To lắm (11–18)',
      multiplier: 2,
      checkWin: (sum) => sum >= 11 && sum <= 18,
    },
  };

  const handleSelectPercent = (percent) => {
    if (!isBettingPhase || balance <= 0) return;
    const raw = Math.floor((balance * percent) / 100);
    setBetAmount(Math.max(1, Math.min(balance, raw)));
  };

  const handleBetInputChange = (e) => {
    if (!isBettingPhase) return;
    const val = Number(e.target.value.replace(/\D/g, ''));
    if (Number.isNaN(val)) {
      setBetAmount(0);
      return;
    }
    setBetAmount(Math.min(balance, val));
  };

  // Bước 1: Chọn cửa cược -> khóa tiền cược và cho phép người chơi tự bấm mở từng viên xúc xắc
  const handleSelectChoice = (choice) => {
    if (!isBettingPhase || betAmount <= 0 || betAmount > balance) return;
    setSelectedChoice(choice);
    setLockedBet(betAmount);
    setLastResult(null);
  };

  // Bước 2: Chốt kết quả khi viên xúc xắc cuối cùng được mở
  const finalizeRound = (finalRevealed) => {
    if (!selectedChoice || !finalRevealed.every(Boolean)) return;

    const config = CHOICE_CONFIG[selectedChoice];
    const isWin = config.checkWin(diceSum);
    // Thắng x2 -> lời +1*bet (tổng nhận 2*bet); Thắng x4 -> lời +3*bet (tổng nhận 4*bet); Thua -> mất -1*bet
    const netDelta = isWin ? lockedBet * (config.multiplier - 1) : -lockedBet;
    const totalPayout = isWin ? lockedBet * config.multiplier : 0;
    const nextBalance = balance + netDelta;

    setBalance(nextBalance);
    setLastResult({
      isWin,
      choiceLabel: config.label,
      multiplier: config.multiplier,
      sum: diceSum,
      dice: [...dice],
      betAmount: lockedBet,
      netDelta,
      totalPayout,
      newBalance: nextBalance,
    });

    setHistory((prev) => [
      {
        id: `round-${Date.now()}-${Math.random()}`,
        roundNumber: prev.length + 1,
        choiceLabel: config.label,
        multiplier: config.multiplier,
        dice: [...dice],
        sum: diceSum,
        betAmount: lockedBet,
        isWin,
        netDelta,
        balanceAfter: nextBalance,
      },
      ...prev,
    ]);

    if (nextBalance > 0 && betAmount > nextBalance) {
      setBetAmount(nextBalance);
    }
  };

  // Bấm vào từng viên xúc xắc để mở
  const handleRevealOneDie = (index) => {
    if (!isRevealingPhase || revealed[index]) return;
    const nextRevealed = [...revealed];
    nextRevealed[index] = true;
    setRevealed(nextRevealed);

    if (nextRevealed.every(Boolean)) {
      finalizeRound(nextRevealed);
    }
  };

  // Mở nhanh tất cả viên còn lại
  const handleRevealAll = () => {
    if (!isRevealingPhase) return;
    const nextRevealed = [true, true, true];
    setRevealed(nextRevealed);
    finalizeRound(nextRevealed);
  };

  // Lắc ván mới
  const handleNextRound = () => {
    if (balance <= 0) return;
    setDice(rollThreeDice());
    setRevealed([false, false, false]);
    setSelectedChoice(null);
    setLockedBet(0);
    setLastResult(null);
  };

  // Chơi lại từ đầu với 2.000 đ
  const handleRestartAll = () => {
    setBalance(INITIAL_BALANCE);
    setBetAmount(200);
    setDice(rollThreeDice());
    setRevealed([false, false, false]);
    setSelectedChoice(null);
    setLockedBet(0);
    setLastResult(null);
    setHistory([]);
  };

  const renderDieCard = (value, index) => {
    const isOpen = revealed[index];
    const canClick = isRevealingPhase && !isOpen;

    const pipsMap = {
      1: [4],
      2: [0, 8],
      3: [0, 4, 8],
      4: [0, 2, 6, 8],
      5: [0, 2, 4, 6, 8],
      6: [0, 2, 3, 5, 6, 8],
    };
    const activePips = pipsMap[value] || [];

    return (
      <button
        key={index}
        type="button"
        onClick={() => handleRevealOneDie(index)}
        disabled={!canClick}
        style={{
          width: '92px',
          height: '92px',
          borderRadius: '18px',
          border: isOpen
            ? '3px solid #cbd5e1'
            : canClick
            ? '3px solid #38bdf8'
            : '3px solid #475569',
          background: isOpen
            ? '#ffffff'
            : 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
          boxShadow: canClick
            ? '0 8px 20px rgba(56, 189, 248, 0.35)'
            : '0 6px 14px rgba(15, 23, 42, 0.16)',
          cursor: canClick ? 'pointer' : 'default',
          padding: isOpen ? '12px' : '8px',
          boxSizing: 'border-box',
          display: isOpen ? 'grid' : 'flex',
          gridTemplateColumns: isOpen ? 'repeat(3, 1fr)' : undefined,
          gridTemplateRows: isOpen ? 'repeat(3, 1fr)' : undefined,
          flexDirection: isOpen ? undefined : 'column',
          alignItems: 'center',
          justifyContent: 'center',
          transition: 'transform 0.15s ease, box-shadow 0.2s ease',
        }}
        onMouseDown={(e) => {
          if (canClick) e.currentTarget.style.transform = 'scale(0.95)';
        }}
        onMouseUp={(e) => {
          e.currentTarget.style.transform = 'scale(1)';
        }}
      >
        {isOpen ? (
          Array.from({ length: 9 }).map((_, idx) => {
            const hasPip = activePips.includes(idx);
            const isRedPip = value === 1 || value === 4;
            return (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {hasPip && (
                  <span
                    style={{
                      width: value === 1 ? '18px' : '14px',
                      height: value === 1 ? '18px' : '14px',
                      borderRadius: '50%',
                      backgroundColor: isRedPip ? '#dc2626' : '#0f172a',
                      display: 'block',
                    }}
                  />
                )}
              </div>
            );
          })
        ) : (
          <>
            <span style={{ fontSize: '28px', fontWeight: 'bold', color: '#f8fafc' }}>?</span>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 'bold',
                color: canClick ? '#38bdf8' : '#94a3b8',
                marginTop: '4px',
              }}
            >
              {canClick ? `Bấm mở #${index + 1}` : `Xúc xắc #${index + 1}`}
            </span>
          </>
        )}
      </button>
    );
  };

  return (
    <div
      style={{
        padding: '40px 20px',
        fontFamily: 'Arial, sans-serif',
        maxWidth: '940px',
        margin: '0 auto',
        textAlign: 'center',
      }}
    >
      <h1 style={{ fontSize: '32px', color: '#0070f3', marginBottom: '8px' }}>
        Tung 3 Xúc Xắc — Tự Tay Lật Kết Quả
      </h1>
      <p style={{ fontSize: '16px', color: '#666', marginBottom: '24px' }}>
        Khởi đầu <strong>2.000 đ</strong>. Chọn cửa <strong>Không to lắm (x2)</strong>,{' '}
        <strong>10–11 (x4)</strong> hoặc <strong>To lắm (x2)</strong> rồi bấm vào từng viên xúc xắc
        để mở!
      </p>

      {/* Thanh chỉ số trên cùng: Tiền tổng + Tiền cược */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '16px',
          marginBottom: '20px',
        }}
      >
        <div
          style={{
            padding: '18px 20px',
            borderRadius: '14px',
            backgroundColor: balance >= INITIAL_BALANCE ? '#f0fdf4' : '#fef2f2',
            border: `2px solid ${balance >= INITIAL_BALANCE ? '#4ade80' : '#fca5a5'}`, }} > <div style={{ fontSize: '13px', fontWeight: 'bold', color: balance >= INITIAL_BALANCE ? '#15803d' : '#b91c1c', marginBottom: '4px', }} > TIỀN TỔNG HIỆN CÓ </div> <div style={{ fontSize: '32px', fontWeight: 'bold', color: balance >= INITIAL_BALANCE ? '#166534' : '#991b1b', wordBreak: 'break-word', overflowWrap: 'anywhere', }} > {formatMoney(balance)} </div> </div>  <div style={{ padding: '18px 20px', borderRadius: '14px', backgroundColor: '#eff6ff', border: '2px solid #93c5fd', }} > <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#1d4ed8', marginBottom: '4px' }}> {selectedChoice ? 'ĐANG CƯỢC VÁN NÀY' : 'TIỀN CƯỢC DỰ KIẾN'} </div> <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#1e3a8a', wordBreak: 'break-word', overflowWrap: 'anywhere', }} > {formatMoney(selectedChoice ? lockedBet : betAmount)} </div> <div style={{ marginTop: '4px', fontSize: '12px', color: '#3b82f6', fontWeight: 'bold' }}> {selectedChoice ? `Cửa đã chọn: ${CHOICE_CONFIG[selectedChoice].label} (x${CHOICE_CONFIG[selectedChoice].multiplier})` : balance > 0 ? `Chiếm ${((betAmount / balance) * 100).toFixed(1)}% tiền tổng`
              : 'Hết vốn'}
          </div>
        </div>
      </div>

      {/* Khu vực 3 viên xúc xắc bấm mở từng viên */}
      <div
        style={{
          padding: '30px 20px',
          borderRadius: '16px',
          backgroundColor: '#f8fafc',
          border: `3px solid ${isRevealingPhase ? '#38bdf8' : '#cbd5e1'}`,
          marginBottom: '22px',
        }}
      >
        <div
          style={{
            fontSize: '15px',
            color: isRevealingPhase ? '#0284c7' : '#64748b',
            marginBottom: '18px',
            fontWeight: 'bold',
          }}
        >
          {isBettingPhase && '3 XÚC XẮC ĐÃ TUNG XONG — HÃY CHỌN CỬA CƯỢC BÊN DƯỚI ĐỂ MỞ'}
          {isRevealingPhase &&
            `BẤM VÀO TỪNG VIÊN XÚC XẮC ĐỂ LẬT KẾT QUẢ (ĐÃ MỞ: ${revealedSum} ĐIỂM)`} {allRevealed && `KẾT QUẢ CUỐI CÙNG: ${dice[0]} + ${dice[1]} +${dice
