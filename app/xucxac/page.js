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
            border: `2px solid ${balance >= INITIAL_BALANCE ? '#4ade80' : '#fca5a5'}`,
          }}
        >
          <div
            style={{
              fontSize: '13px',
              fontWeight: 'bold',
              color: balance >= INITIAL_BALANCE ? '#15803d' : '#b91c1c',
              marginBottom: '4px',
            }}
          >
            TIỀN TỔNG HIỆN CÓ
          </div>
          <div
            style={{
              fontSize: '32px',
              fontWeight: 'bold',
              color: balance >= INITIAL_BALANCE ? '#166534' : '#991b1b',
              wordBreak: 'break-word',
              overflowWrap: 'anywhere',
            }}
          >
            {formatMoney(balance)}
          </div>
        </div>

        <div
          style={{
            padding: '18px 20px',
            borderRadius: '14px',
            backgroundColor: '#eff6ff',
            border: '2px solid #93c5fd',
          }}
        >
          <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#1d4ed8', marginBottom: '4px' }}>
            {selectedChoice ? 'ĐANG CƯỢC VÁN NÀY' : 'TIỀN CƯỢC DỰ KIẾN'}
          </div>
          <div
            style={{
              fontSize: '32px',
              fontWeight: 'bold',
              color: '#1e3a8a',
              wordBreak: 'break-word',
              overflowWrap: 'anywhere',
            }}
          >
            {formatMoney(selectedChoice ? lockedBet : betAmount)}
          </div>
          <div style={{ marginTop: '4px', fontSize: '12px', color: '#3b82f6', fontWeight: 'bold' }}>
            {selectedChoice
              ? `Cửa đã chọn: ${CHOICE_CONFIG[selectedChoice].label} (x${CHOICE_CONFIG[selectedChoice].multiplier})`
              : balance > 0
              ? `Chiếm ${((betAmount / balance) * 100).toFixed(1)}% tiền tổng`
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
            `BẤM VÀO TỪNG VIÊN XÚC XẮC ĐỂ LẬT KẾT QUẢ (ĐÃ MỞ: ${revealedSum} ĐIỂM)`}
          {allRevealed &&
            `KẾT QUẢ CUỐI CÙNG: ${dice[0]} + ${dice[1]} + ${dice[2]} = ${diceSum} ĐIỂM`}
        </div>

        <div
          style={{
            display: 'flex',
            gap: '20px',
            justifyContent: 'center',
            alignItems: 'center',
            flexWrap: 'wrap',
          }}
        >
          {dice.map((val, idx) => renderDieCard(val, idx))}
        </div>

        {isRevealingPhase && (
          <div style={{ marginTop: '18px' }}>
            <button
              type="button"
              onClick={handleRevealAll}
              style={{
                padding: '8px 18px',
                borderRadius: '8px',
                border: '1px solid #94a3b8',
                backgroundColor: '#ffffff',
                color: '#334155',
                fontSize: '13px',
                fontWeight: 'bold',
                cursor: 'pointer',
              }}
            >
              Mở nhanh tất cả xúc xắc còn lại
            </button>
          </div>
        )}
      </div>

      {/* Bộ chọn mức tiền cược trên tiền tổng */}
      {!isOutOfMoney && (
        <div
          style={{
            padding: '18px 20px',
            borderRadius: '14px',
            backgroundColor: '#f8fafc',
            border: '1px solid #e2e8f0',
            marginBottom: '20px',
            opacity: isBettingPhase ? 1 : 0.65,
          }}
        >
          <div
            style={{
              fontSize: '14px',
              fontWeight: 'bold',
              color: '#334155',
              marginBottom: '12px',
            }}
          >
            Chọn phần tiền muốn cược từ tiền tổng:
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: '10px',
              flexWrap: 'wrap',
              marginBottom: '12px',
            }}
          >
            {[
              { label: '10%', pct: 10 },
              { label: '25%', pct: 25 },
              { label: '50%', pct: 50 },
              { label: '75%', pct: 75 },
              { label: 'Tất tay (100%)', pct: 100 },
            ].map((btn) => (
              <button
                key={btn.pct}
                type="button"
                disabled={!isBettingPhase}
                onClick={() => handleSelectPercent(btn.pct)}
                style={{
                  padding: '8px 14px',
                  borderRadius: '8px',
                  border: '1px solid #93c5fd',
                  backgroundColor: isBettingPhase ? '#eff6ff' : '#e2e8f0',
                  color: isBettingPhase ? '#1d4ed8' : '#94a3b8',
                  fontWeight: 'bold',
                  fontSize: '13px',
                  cursor: isBettingPhase ? 'pointer' : 'not-allowed',
                }}
              >
                {btn.label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '14px', color: '#475569' }}>Nhập số tiền cụ thể:</span>
            <input
              type="text"
              disabled={!isBettingPhase}
              value={selectedChoice ? lockedBet : betAmount}
              onChange={handleBetInputChange}
              style={{
                width: '150px',
                padding: '8px 12px',
                borderRadius: '8px',
                border: '2px solid #cbd5e1',
                fontSize: '16px',
                fontWeight: 'bold',
                textAlign: 'right',
                color: '#0f172a',
              }}
            />
            <span style={{ fontSize: '14px', fontWeight: 'bold', color: '#475569' }}>đ</span>
          </div>
        </div>
      )}

      {/* Thông báo kết quả sau khi mở đủ 3 viên */}
      {lastResult && (
        <div
          style={{
            padding: '14px 16px',
            backgroundColor: lastResult.isWin ? '#dcfce7' : '#fee2e2',
            color: lastResult.isWin ? '#166534' : '#991b1b',
            borderRadius: '10px',
            marginBottom: '20px',
            fontSize: '16px',
            fontWeight: 'bold',
          }}
        >
          {lastResult.isWin
            ? `CHUẨN LUÔN! Tổng ${lastResult.sum} điểm — Trúng ${lastResult.choiceLabel} (x${
                lastResult.multiplier
              }), lãi +${formatMoney(lastResult.netDelta)} (Nhận về ${formatMoney(
                lastResult.totalPayout
              )})!`
            : `TOANG RỒI! Tổng ${lastResult.sum} điểm — Trượt ${lastResult.choiceLabel}, mất -${formatMoney(
                lastResult.betAmount
              )}.`}
        </div>
      )}

      {/* 3 Ô CỬA CƯỢC: KHÔNG TO LẮM (x2) | 10-11 (x4) | TO LẮM (x2) */}
      {isOutOfMoney ? (
        <div style={{ marginBottom: '30px' }}>
          <div
            style={{
              padding: '16px',
              backgroundColor: '#fef3c7',
              color: '#92400e',
              borderRadius: '12px',
              marginBottom: '16px',
              fontSize: '18px',
              fontWeight: 'bold',
            }}
          >
            Bạn đã cháy túi (0 đ)!
          </div>
          <button
            type="button"
            onClick={handleRestartAll}
            style={{
              padding: '16px 40px',
              backgroundColor: '#0f172a',
              color: 'white',
              border: 'none',
              borderRadius: '10px',
              fontSize: '18px',
              fontWeight: 'bold',
              cursor: 'pointer',
            }}
          >
            Chơi lại từ đầu (2.000 đ)
          </button>
        </div>
      ) : allRevealed ? (
        <div style={{ marginBottom: '30px' }}>
          <button
            type="button"
            onClick={handleNextRound}
            style={{
              padding: '18px 44px',
              backgroundColor: '#22c55e',
              color: 'white',
              border: 'none',
              borderRadius: '12px',
              fontSize: '18px',
              fontWeight: 'bold',
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(34, 197, 94, 0.35)',
            }}
          >
            Tung 3 xúc xắc ván tiếp theo & Úp lại
          </button>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '14px',
            marginBottom: '30px',
          }}
        >
          {/* Ô trái: Không to lắm (3 - 10) x2 */}
          <button
            type="button"
            onClick={() => handleSelectChoice('KHONG_TO_LAM')}
            disabled={!isBettingPhase || betAmount <= 0 || betAmount > balance}
            style={{
              padding: '22px 14px',
              backgroundColor:
                selectedChoice === 'KHONG_TO_LAM'
                  ? '#d97706'
                  : isBettingPhase && betAmount > 0 && betAmount <= balance
                  ? '#f59e0b'
                  : '#94a3b8',
              color: 'white',
              border: selectedChoice === 'KHONG_TO_LAM' ? '3px solid #0f172a' : 'none',
              borderRadius: '12px',
              cursor:
                isBettingPhase && betAmount > 0 && betAmount <= balance ? 'pointer' : 'not-allowed',
              boxShadow: '0 4px 12px rgba(245, 158, 11, 0.3)',
            }}
          >
            <div style={{ fontSize: '20px', fontWeight: 'bold', marginBottom: '6px' }}>
              KHÔNG TO LẮM (3–10)
            </div>
            <div style={{ fontSize: '13px', opacity: 0.95 }}>
              Đúng ăn <strong>x2</strong> ({formatMoney((selectedChoice ? lockedBet : betAmount) * 2)})
            </div>
          </button>

          {/* Ô giữa: 10 - 11 x4 */}
          <button
            type="button"
            onClick={() => handleSelectChoice('MID_10_11')}
            disabled={!isBettingPhase || betAmount <= 0 || betAmount > balance}
            style={{
              padding: '22px 14px',
              backgroundColor:
                selectedChoice === 'MID_10_11'
                  ? '#7c3aed'
                  : isBettingPhase && betAmount > 0 && betAmount <= balance
                  ? '#8b5cf6'
                  : '#94a3b8',
              color: 'white',
              border: selectedChoice === 'MID_10_11' ? '3px solid #0f172a' : 'none',
              borderRadius: '12px',
              cursor:
                isBettingPhase && betAmount > 0 && betAmount <= balance ? 'pointer' : 'not-allowed',
              boxShadow: '0 4px 12px rgba(139, 92, 246, 0.35)',
            }}
          >
            <div style={{ fontSize: '20px', fontWeight: 'bold', marginBottom: '6px' }}>
              10 – 11 (Ăn x4)
            </div>
            <div style={{ fontSize: '13px', opacity: 0.95 }}>
              Tổng 10 hoặc 11 ăn <strong>x4</strong> (
              {formatMoney((selectedChoice ? lockedBet : betAmount) * 4)})
            </div>
          </button>

          {/* Ô phải: To lắm (11 - 18) x2 */}
          <button
            type="button"
            onClick={() => handleSelectChoice('TO_LAM')}
            disabled={!isBettingPhase || betAmount <= 0 || betAmount > balance}
            style={{
              padding: '22px 14px',
              backgroundColor:
                selectedChoice === 'TO_LAM'
                  ? '#0369a1'
                  : isBettingPhase && betAmount > 0 && betAmount <= balance
                  ? '#0070f3'
                  : '#94a3b8',
              color: 'white',
              border: selectedChoice === 'TO_LAM' ? '3px solid #0f172a' : 'none',
              borderRadius: '12px',
              cursor:
                isBettingPhase && betAmount > 0 && betAmount <= balance ? 'pointer' : 'not-allowed',
              boxShadow: '0 4px 12px rgba(0, 112, 243, 0.3)',
            }}
          >
            <div style={{ fontSize: '20px', fontWeight: 'bold', marginBottom: '6px' }}>
              TO LẮM (11–18)
            </div>
            <div style={{ fontSize: '13px', opacity: 0.95 }}>
              Đúng ăn <strong>x2</strong> ({formatMoney((selectedChoice ? lockedBet : betAmount) * 2)})
            </div>
          </button>
        </div>
      )}

      {/* Lịch sử các ván đã chơi */}
      {history.length > 0 && (
        <div style={{ textAlign: 'left', marginTop: '20px' }}>
          <h3
            style={{
              fontSize: '16px',
              color: '#494155',
              borderBottom: '2px solid #e2e8f0',
              paddingBottom: '8px',
              marginBottom: '12px',
            }}
          >
            Lịch sử ván đấu ({history.length})
          </h3>
          <div style={{ maxHeight: '260px', overflowY: 'auto' }}>
            {history.map((item) => (
              <div
                key={item.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '10px 14px',
                  marginBottom: '8px',
                  borderRadius: '8px',
                  backgroundColor: item.isWin ? '#f0fdf4' : '#fef2f2',
                  border: `1px solid ${item.isWin ? '#bbf7d0' : '#fecaca'}`,
                  fontSize: '14px',
                }}
              >
                <span>
                  <strong>[Ván #{item.roundNumber}]:</strong> Chọn{' '}
                  <strong>{item.choiceLabel}</strong> • Ra{' '}
                  <strong>
                    [{item.dice.join('-')}] = {item.sum}
                  </strong>{' '}
                  —{' '}
                  {item.isWin ? (
                    <span style={{ color: '#16a34a', fontWeight: 'bold' }}>
                      Thắng +{formatMoney(item.netDelta)} (x{item.multiplier})
                    </span>
                  ) : (
                    <span style={{ color: '#dc2626', fontWeight: 'bold' }}>
                      Thua -{formatMoney(item.betAmount)}
                    </span>
                  )}
                </span>
                <span
                  style={{
                    fontWeight: 'bold',
                    color: '#0f172a',
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                  }}
                >
                  Tổng: {formatMoney(item.balanceAfter)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
