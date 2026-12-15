'use client';

import { useState, useCallback } from 'react';

export default function DiceGuessGamePage() {
  const INITIAL_BALANCE = 50000;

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

  const [balance, setBalance] = useState(INITIAL_BALANCE);
  const [betAmount, setBetAmount] = useState(200);
  const [dice, setDice] = useState(() => rollThreeDice());
  const [revealed, setRevealed] = useState([false, false, false]);
  const [selectedChoice, setSelectedChoice] = useState(null);
  const [lockedBet, setLockedBet] = useState(0);
  const [lastResult, setLastResult] = useState(null);
  const [history, setHistory] = useState([]);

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

  const allRevealed = revealed[0] && revealed[1] && revealed[2];
  const isPickingChoice = selectedChoice === null && !allRevealed;
  const isOpeningDice = selectedChoice !== null && !allRevealed;
  const isOutOfMoney = balance <= 0 && !selectedChoice;

  const diceSum = dice[0] + dice[1] + dice[2];
  const currentSumSoFar = dice.reduce((sum, val, i) => (revealed[i] ? sum + val : sum), 0);

  const checkWinChoice = (choice, sum) => {
    if (choice === 'KHONG_TO_LAM') return { win: sum >= 3 && sum <= 10, mult: 2, label: 'Không to lắm (3–10)' };
    if (choice === 'MID_10_11') return { win: sum === 10 || sum === 11, mult: 4, label: '10–11 (x4)' };
    return { win: sum >= 11 && sum <= 18, mult: 2, label: 'To lắm (11–18)' };
  };

  const handleSelectPercent = (percent) => {
    if (!isPickingChoice || balance <= 0) return;
    const raw = Math.floor((balance * percent) / 100);
    setBetAmount(Math.max(1, Math.min(balance, raw)));
  };

  const handleBetInputChange = (e) => {
    if (!isPickingChoice) return;
    const val = Number(e.target.value.replace(/\D/g, ''));
    if (Number.isNaN(val)) {
      setBetAmount(0);
      return;
    }
    setBetAmount(Math.min(balance, val));
  };

  const handleChooseSide = (choice) => {
    if (!isPickingChoice || betAmount <= 0 || betAmount > balance) return;
    setSelectedChoice(choice);
    setLockedBet(betAmount);
    setLastResult(null);
  };

  const handleOpenDie = (index) => {
    if (!isOpeningDice || revealed[index]) return;
    const nextRevealed = [...revealed];
    nextRevealed[index] = true;
    setRevealed(nextRevealed);

    if (nextRevealed.every(Boolean)) {
      const { win, mult, label } = checkWinChoice(selectedChoice, diceSum);
      const delta = win ? lockedBet * (mult - 1) : -lockedBet;
      const nextBalance = balance + delta;

      setBalance(nextBalance);
      setLastResult({
        isWin: win,
        label,
        mult,
        sum: diceSum,
        bet: lockedBet,
        delta,
      });

      setHistory((prev) => [
        {
          id: `round-${Date.now()}-${Math.random()}`,
          roundNumber: prev.length + 1,
          label,
          mult,
          dice: [...dice],
          sum: diceSum,
          bet: lockedBet,
          isWin: win,
          delta,
          balanceAfter: nextBalance,
        },
        ...prev,
      ]);

      if (nextBalance > 0 && betAmount > nextBalance) {
        setBetAmount(nextBalance);
      }
    }
  };

  const handleNextRound = () => {
    if (balance <= 0) return;
    setDice(rollThreeDice());
    setRevealed([false, false, false]);
    setSelectedChoice(null);
    setLockedBet(0);
    setLastResult(null);
  };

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

  const renderDieFace = (value, index) => {
    const isOpen = revealed[index];
    const canClick = isOpeningDice && !isOpen;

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
        onClick={() => handleOpenDie(index)}
        disabled={!canClick}
        style={{
          width: '86px',
          height: '86px',
          backgroundColor: isOpen ? '#ffffff' : '#1e293b',
          color: isOpen ? '#0f172a' : '#f8fafc',
          borderRadius: '16px',
          border: canClick ? '3px solid #0070f3' : '2px solid #cbd5e1',
          boxShadow: '0 6px 14px rgba(15, 23, 42, 0.14)',
          display: isOpen ? 'grid' : 'flex',
          gridTemplateColumns: isOpen ? 'repeat(3, 1fr)' : undefined,
          gridTemplateRows: isOpen ? 'repeat(3, 1fr)' : undefined,
          flexDirection: isOpen ? undefined : 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: isOpen ? '10px' : '8px',
          boxSizing: 'border-box',
          cursor: canClick ? 'pointer' : 'default',
        }}
      >
        {isOpen ? (
          Array.from({ length: 9 }).map((_, idx) => {
            const hasPip = activePips.includes(idx);
            const isRedPip = value === 1 || value === 4;
            return (
              <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {hasPip && (
                  <span
                    style={{
                      width: value === 1 ? '16px' : '12px',
                      height: value === 1 ? '16px' : '12px',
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
            <span style={{ fontSize: '24px', fontWeight: 'bold' }}>?</span>
            <span style={{ fontSize: '11px', color: canClick ? '#93c5fd' : '#94a3b8' }}>
              {canClick ? `Mở #${index + 1}` : `#${index + 1}`}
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
        maxWidth: '920px',
        margin: '0 auto',
        textAlign: 'center',
      }}
    >
      <h1 style={{ fontSize: '32px', color: '#0070f3', marginBottom: '8px' }}>
        Tung 3 Xúc Xắc — Đoán To Hay Nhỏ
      </h1>
      <p style={{ fontSize: '16px', color: '#666', marginBottom: '24px' }}>
        Khởi đầu <strong>2.000 đ</strong>. Chọn cửa rồi tự bấm mở từng viên xúc xắc để chốt kết quả.
      </p>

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
          <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#15803d', marginBottom: '4px' }}>
            TIỀN TỔNG HIỆN CÓ
          </div>
          <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#166534' }}>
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
            TIỀN CƯỢC VÁN NÀY
          </div>
          <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#1e3a8a' }}>
            {formatMoney(selectedChoice ? lockedBet : betAmount)}
          </div>
        </div>
      </div>

      <div
        style={{
          padding: '28px 20px',
          borderRadius: '16px',
          backgroundColor: '#f8fafc',
          border: '3px solid #cbd5e1',
          marginBottom: '22px',
        }}
      >
        <div style={{ fontSize: '14px', color: '#64748b', marginBottom: '16px', fontWeight: 'bold' }}>
          {isPickingChoice && '3 XÚC XẮC ĐÃ TUNG — CHỌN CỬA CƯỢC BÊN DƯỚI'}
          {isOpeningDice && `BẤM TỪNG VIÊN ĐỂ LẬT (ĐÃ MỞ TỔNG: ${currentSumSoFar} ĐIỂM)`}
          {allRevealed && `KẾT QUẢ: ${dice[0]} + ${dice[1]} + ${dice[2]} = ${diceSum} ĐIỂM`}
        </div>

        <div style={{ display: 'flex', gap: '18px', justifyContent: 'center' }}>
          {dice.map((val, idx) => renderDieFace(val, idx))}
        </div>
      </div>

      {!isOutOfMoney && (
        <div
          style={{
            padding: '16px 20px',
            borderRadius: '14px',
            backgroundColor: '#f8fafc',
            border: '1px solid #e2e8f0',
            marginBottom: '20px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '10px' }}>
            {[10, 25, 50, 75, 100].map((pct) => (
              <button
                key={pct}
                type="button"
                disabled={!isPickingChoice}
                onClick={() => handleSelectPercent(pct)}
                style={{
                  padding: '8px 14px',
                  borderRadius: '8px',
                  border: '1px solid #93c5fd',
                  backgroundColor: isPickingChoice ? '#eff6ff' : '#e2e8f0',
                  color: isPickingChoice ? '#1d4ed8' : '#94a3b8',
                  fontWeight: 'bold',
                  cursor: isPickingChoice ? 'pointer' : 'not-allowed',
                }}
              >
                {pct === 100 ? 'Tất tay (100%)' : `${pct}%`}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}>
            <span>Tiền cược:</span>
            <input
              type="text"
              disabled={!isPickingChoice}
              value={selectedChoice ? lockedBet : betAmount}
              onChange={handleBetInputChange}
              style={{
                width: '140px',
                padding: '6px 10px',
                borderRadius: '8px',
                border: '2px solid #cbd5e1',
                fontWeight: 'bold',
                textAlign: 'right',
              }}
            />
            <span>đ</span>
          </div>
        </div>
      )}

      {lastResult && (
        <div
          style={{
            padding: '14px 16px',
            backgroundColor: lastResult.isWin ? '#dcfce7' : '#fee2e2',
            color: lastResult.isWin ? '#166534' : '#991b1b',
            borderRadius: '10px',
            marginBottom: '20px',
            fontWeight: 'bold',
          }}
        >
          {lastResult.isWin
            ? `Trúng ${lastResult.label} (x${lastResult.mult}) — Lãi +${formatMoney(lastResult.delta)}!`
            : `Trượt ${lastResult.label} — Mất -${formatMoney(lastResult.bet)}.`}
        </div>
      )}

      {isOutOfMoney ? (
        <button
          type="button"
          onClick={handleRestartAll}
          style={{
            padding: '16px 36px',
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
      ) : allRevealed ? (
        <button
          type="button"
          onClick={handleNextRound}
          style={{
            padding: '16px 36px',
            backgroundColor: '#22c55e',
            color: 'white',
            border: 'none',
            borderRadius: '10px',
            fontSize: '18px',
            fontWeight: 'bold',
            cursor: 'pointer',
          }}
        >
          Tung ván mới
        </button>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '14px',
            marginBottom: '28px',
          }}
        >
          <button
            type="button"
            disabled={!isPickingChoice || betAmount <= 0 || betAmount > balance}
            onClick={() => handleChooseSide('KHONG_TO_LAM')}
            style={{
              padding: '20px 12px',
              backgroundColor: selectedChoice === 'KHONG_TO_LAM' ? '#d97706' : '#f59e0b',
              color: 'white',
              border: selectedChoice === 'KHONG_TO_LAM' ? '3px solid #0f172a' : 'none',
              borderRadius: '12px',
              fontWeight: 'bold',
              cursor: isPickingChoice ? 'pointer' : 'not-allowed',
            }}
          >
            <div>KHÔNG TO LẮM (3–10)</div>
            <div style={{ fontSize: '13px', marginTop: '4px' }}>Ăn x2</div>
          </button>

          <button
            type="button"
            disabled={!isPickingChoice || betAmount <= 0 || betAmount > balance}
            onClick={() => handleChooseSide('MID_10_11')}
            style={{
              padding: '20px 12px',
              backgroundColor: selectedChoice === 'MID_10_11' ? '#6d28d9' : '#8b5cf6',
              color: 'white',
              border: selectedChoice === 'MID_10_11' ? '3px solid #0f172a' : 'none',
              borderRadius: '12px',
              fontWeight: 'bold',
              cursor: isPickingChoice ? 'pointer' : 'not-allowed',
            }}
          >
            <div>10 – 11</div>
            <div style={{ fontSize: '13px', marginTop: '4px' }}>Ăn x4</div>
          </button>

          <button
            type="button"
            disabled={!isPickingChoice || betAmount <= 0 || betAmount > balance}
            onClick={() => handleChooseSide('TO_LAM')}
            style={{
              padding: '20px 12px',
              backgroundColor: selectedChoice === 'TO_LAM' ? '#1d4ed8' : '#0070f3',
              color: 'white',
              border: selectedChoice === 'TO_LAM' ? '3px solid #0f172a' : 'none',
              borderRadius: '12px',
              fontWeight: 'bold',
              cursor: isPickingChoice ? 'pointer' : 'not-allowed',
            }}
          >
            <div>TO LẮM (11–18)</div>
            <div style={{ fontSize: '13px', marginTop: '4px' }}>Ăn x2</div>
          </button>
        </div>
      )}

      {history.length > 0 && (
        <div style={{ textAlign: 'left', marginTop: '20px' }}>
          <h3 style={{ fontSize: '16px', borderBottom: '2px solid #e2e8f0', paddingBottom: '8px' }}>
            Lịch sử ({history.length})
          </h3>
          {history.map((item) => (
            <div
              key={item.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '10px 14px',
                marginBottom: '8px',
                borderRadius: '8px',
                backgroundColor: item.isWin ? '#f0fdf4' : '#fef2f2',
                border: `1px solid ${item.isWin ? '#bbf7d0' : '#fecaca'}`,
                fontSize: '14px',
              }}
            >
              <span>
                <strong>[#{item.roundNumber}]</strong> {item.label} • [{item.dice.join('-')}] = {item.sum} —{' '}
                <strong style={{ color: item.isWin ? '#16a34a' : '#dc2626' }}>
                  {item.isWin ? `+${formatMoney(item.delta)}` : `-${formatMoney(item.bet)}`}
                </strong>
              </span>
              <strong>Tổng: {formatMoney(item.balanceAfter)}</strong>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
