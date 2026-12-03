'use client';

import { useState, useEffect, useCallback } from 'react';

export default function DiceGuessGamePage() {
  const INITIAL_BALANCE = 2000;

  const [balance, setBalance] = useState(INITIAL_BALANCE);
  const [betAmount, setBetAmount] = useState(200);
  const [dice, setDice] = useState([1, 1, 1]);
  const [isCovered, setIsCovered] = useState(true);
  const [lastResult, setLastResult] = useState(null); // { isWin, choice, sum, dice, delta, newBalance }
  const [history, setHistory] = useState([]);

  // Hàm random công bằng bằng Web Crypto API giống trang RiskGamePage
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

  // Khởi tạo tung 3 xúc xắc và úp bát ngay khi vào trang
  useEffect(() => {
    setDice(rollThreeDice());
    setIsCovered(true);
  }, [rollThreeDice]);

  const isOutOfMoney = balance <= 0;
  const diceSum = dice[0] + dice[1] + dice[2];
  // To lắm: 11 -> 18 | Không to lắm: 3 -> 10
  const actualOutcome = diceSum >= 11 ? 'TO_LAM' : 'KHONG_TO_LAM';

  // Chọn tỷ lệ tiền cược dựa trên tổng tiền hiện có
  const handleSelectPercent = (percent) => {
    if (isOutOfMoney) return;
    const raw = Math.floor((balance * percent) / 100);
    setBetAmount(Math.max(1, Math.min(balance, raw)));
  };

  const handleBetInputChange = (e) => {
    const val = Number(e.target.value.replace(/\D/g, ''));
    if (Number.isNaN(val)) {
      setBetAmount(0);
      return;
    }
    setBetAmount(Math.min(balance, val));
  };

  // Xử lý đặt cược vào ô "To lắm" hoặc "Không to lắm" -> Mở bát tính tiền
  const handlePlaceBet = (choice) => {
    if (isOutOfMoney || betAmount <= 0 || betAmount > balance || !isCovered) return;

    const isWin = choice === actualOutcome;
    const delta = isWin ? betAmount : -betAmount;
    const nextBalance = balance + delta;

    setIsCovered(false);
    setBalance(nextBalance);
    setLastResult({
      isWin,
      choice,
      sum: diceSum,
      dice: [...dice],
      betAmount,
      delta,
      newBalance: nextBalance,
    });

    setHistory((prev) => [
      {
        id: `round-${Date.now()}-${Math.random()}`,
        roundNumber: prev.length + 1,
        choiceLabel: choice === 'TO_LAM' ? 'To lắm (11–18)' : 'Không to lắm (3–10)',
        dice: [...dice],
        sum: diceSum,
        betAmount,
        isWin,
        delta,
        balanceAfter: nextBalance,
      },
      ...prev,
    ]);

    // Tự điều chỉnh mức cược cho ván sau nếu tiền tổng giảm xuống thấp hơn mức cược cũ
    if (nextBalance > 0 && betAmount > nextBalance) {
      setBetAmount(nextBalance);
    }
  };

  // Lắc ván mới (tung 3 xúc xắc mới và úp bát lại)
  const handleNextRound = () => {
    if (isOutOfMoney) return;
    setDice(rollThreeDice());
    setIsCovered(true);
    setLastResult(null);
  };

  // Chơi lại từ đầu với 2.000 đ
  const handleRestartAll = () => {
    setBalance(INITIAL_BALANCE);
    setBetAmount(200);
    setDice(rollThreeDice());
    setIsCovered(true);
    setLastResult(null);
    setHistory([]);
  };

  const renderDieFace = (value) => {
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
      <div
        style={{
          width: '74px',
          height: '74px',
          backgroundColor: '#ffffff',
          borderRadius: '14px',
          border: '2px solid #cbd5e1',
          boxShadow: '0 6px 14px rgba(15, 23, 42, 0.12)',
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gridTemplateRows: 'repeat(3, 1fr)',
          padding: '10px',
          boxSizing: 'border-box',
        }}
      >
        {Array.from({ length: 9 }).map((_, idx) => {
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
        })}
      </div>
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
        Khởi đầu với <strong>2.000 đ</strong>. 3 xúc xắc đã được tung và úp bát — chọn số tiền cược và
        đoán <strong>To lắm (11–18)</strong> hoặc <strong>Không to lắm (3–10)</strong>.
      </p>

      {/* Thanh chỉ số trên cùng: Tiền tổng + Tiền đang chọn cược */}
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
            TIỀN CƯỢC VÁN NÀY (ĐÚNG X2)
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
            {formatMoney(betAmount)}
          </div>
          <div style={{ marginTop: '4px', fontSize: '12px', color: '#3b82f6', fontWeight: 'bold' }}>
            {balance > 0 ? `Chiếm ${((betAmount / balance) * 100).toFixed(1)}% tiền tổng` : 'Hết vốn'}
          </div>
        </div>
      </div>

      {/* Khu vực 3 xúc xắc + Bát che kết quả */}
      <div
        style={{
          padding: '32px 20px',
          borderRadius: '16px',
          backgroundColor: '#f8fafc',
          border: '3px solid #cbd5e1',
          marginBottom: '22px',
          position: 'relative',
          minHeight: '190px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            fontSize: '14px',
            color: '#64748b',
            marginBottom: '16px',
            fontWeight: 'bold',
          }}
        >
          {isCovered
            ? '3 XÚC XẮC ĐÃ TUNG XONG & ĐANG BỊ CHE KÍN'
            : `KẾT QUẢ MỞ BÁT: ${dice[0]} + ${dice[1]} + ${dice[2]} = ${diceSum} ĐIỂM (${
                diceSum >= 11 ? 'TO LẮM' : 'KHÔNG TO LẮM'
              })`}
        </div>

        {/* 3 viên xúc xắc */}
        <div style={{ position: 'relative', display: 'inline-block', padding: '12px 20px' }}>
          <div style={{ display: 'flex', gap: '16px', justifyContent: 'center' }}>
            {dice.map((val, idx) => (
              <div key={idx}>{renderDieFace(val)}</div>
            ))}
          </div>

          {/* Lớp bát che kết quả */}
          {isCovered && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
                borderRadius: '20px',
                border: '3px solid #475569',
                boxShadow: '0 10px 25px rgba(15, 23, 42, 0.35)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#f8fafc',
              }}
            >
              <div style={{ fontSize: '26px', fontWeight: 'bold', letterSpacing: '2px' }}>
                ? ? ?
              </div>
              <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '4px' }}>
                Đặt cược để mở kết quả
              </div>
            </div>
          )}
        </div>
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
                disabled={!isCovered}
                onClick={() => handleSelectPercent(btn.pct)}
                style={{
                  padding: '8px 14px',
                  borderRadius: '8px',
                  border: '1px solid #93c5fd',
                  backgroundColor: isCovered ? '#eff6ff' : '#e2e8f0',
                  color: isCovered ? '#1d4ed8' : '#94a3b8',
                  fontWeight: 'bold',
                  fontSize: '13px',
                  cursor: isCovered ? 'pointer' : 'not-allowed',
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
              disabled={!isCovered}
              value={betAmount}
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

      {/* Thông báo kết quả ván vừa mở bát */}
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
            ? `CHUẨN LUÔN! Tổng ${lastResult.sum} điểm (${
                lastResult.sum >= 11 ? 'To lắm' : 'Không to lắm'
              }) — Bạn ăn +${formatMoney(lastResult.betAmount)} (Nhận về ${formatMoney(
                lastResult.betAmount * 2
              )})!`
            : `TOANG RỒI! Tổng ${lastResult.sum} điểm (${
                lastResult.sum >= 11 ? 'To lắm' : 'Không to lắm'
              }) — Bạn mất -${formatMoney(lastResult.betAmount)}.`}
        </div>
      )}

      {/* 2 Ô CHỌN: TO LẮM | KHÔNG TO LẮM (hoặc nút Lắc ván mới / Chơi lại) */}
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
      ) : isCovered ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '16px',
            marginBottom: '30px',
          }}
        >
          {/* Ô 1: To lắm (11 - 18) */}
          <button
            onClick={() => handlePlaceBet('TO_LAM')}
            disabled={betAmount <= 0 || betAmount > balance}
            style={{
              padding: '24px 16px',
              backgroundColor: betAmount > 0 && betAmount <= balance ? '#0070f3' : '#94a3b8',
              color: 'white',
              border: 'none',
              borderRadius: '12px',
              cursor: betAmount > 0 && betAmount <= balance ? 'pointer' : 'not-allowed',
              boxShadow: '0 4px 12px rgba(0, 112, 243, 0.3)',
            }}
          >
            <div style={{ fontSize: '22px', fontWeight: 'bold', marginBottom: '6px' }}>
              TO LẮM (11 – 18)
            </div>
            <div style={{ fontSize: '13px', opacity: 0.92 }}>
              Đúng nhận gấp đôi ({formatMoney(betAmount * 2)}) • Sai mất {formatMoney(betAmount)}
            </div>
          </button>

          {/* Ô 2: Không to lắm (3 - 10) */}
          <button
            onClick={() => handlePlaceBet('KHONG_TO_LAM')}
            disabled={betAmount <= 0 || betAmount > balance}
            style={{
              padding: '24px 16px',
              backgroundColor: betAmount > 0 && betAmount <= balance ? '#f59e0b' : '#94a3b8',
              color: 'white',
              border: 'none',
              borderRadius: '12px',
              cursor: betAmount > 0 && betAmount <= balance ? 'pointer' : 'not-allowed',
              boxShadow: '0 4px 12px rgba(245, 158, 11, 0.3)',
            }}
          >
            <div style={{ fontSize: '22px', fontWeight: 'bold', marginBottom: '6px' }}>
              KHÔNG TO LẮM (3 – 10)
            </div>
            <div style={{ fontSize: '13px', opacity: 0.95 }}>
              Đúng nhận gấp đôi ({formatMoney(betAmount * 2)}) • Sai mất {formatMoney(betAmount)}
            </div>
          </button>
        </div>
      ) : (
        <div style={{ marginBottom: '30px' }}>
          <button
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
            Tung 3 xúc xắc ván tiếp theo & Che lại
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
                      Thắng +{formatMoney(item.betAmount)}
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
