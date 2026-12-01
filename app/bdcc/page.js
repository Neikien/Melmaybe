'use client';

import { useState } from 'react';

export default function RiskGamePage() {
  const INITIAL_MONEY = 36;
  const INITIAL_TURNS = 36;

  const [turnsLeft, setTurnsLeft] = useState(INITIAL_TURNS);
  const [earnedMoney, setEarnedMoney] = useState(0); // Tiền đã kiếm được (chốt khi bấm Dừng)
  const [currentMoney, setCurrentMoney] = useState(INITIAL_MONEY); // Tiền đang cược ở lượt/ván hiện tại
  const [survivalProb, setSurvivalProb] = useState(1); // Tỷ lệ sống sót tích lũy của ván hiện tại
  const [lastEvent, setLastEvent] = useState(null); // 'banked' | 'busted' | 'finished' | null
  const [history, setHistory] = useState([]);

  // Hàm RNG độc lập theo tỷ lệ thành công truyền vào (ví dụ 0.67 hoặc 0.99)
  const rollProbability = (successRate) => {
    if (typeof window !== 'undefined' && window.crypto) {
      const array = new Uint32Array(1);
      window.crypto.getRandomValues(array);
      const randomValue = array[0] / (0xffffffff + 1);
      return randomValue < successRate;
    }
    return Math.random() < successRate;
  };

  // Định dạng tiền tệ: số nhỏ giữ nguyên, số lớn chuyển sang dạng a x 10^n
  const formatMoney = (amount) => {
    if (amount === 0) return '0 đ';
    if (!Number.isFinite(amount)) return 'Vô cực đ';

    if (Math.abs(amount) >= 1e6) {
      const exponent = Math.floor(Math.log10(Math.abs(amount)));
      const mantissa = amount / Math.pow(10, exponent);
      const formattedMantissa = mantissa.toFixed(2).replace('.', ',');
      return `${formattedMantissa} × 10^${exponent} đ`;
    }

    return amount.toLocaleString('vi-VN') + ' đ';
  };

  const isGameOver = turnsLeft <= 0;

  // Xử lý lượt cược chung cho Gấp đôi (x2, 67%) và x1.01 (99%)
  const handleBet = ({ label, multiplier, successRate }) => {
    if (isGameOver) return;

    const nextTurnsLeft = turnsLeft - 1;
    const usedTurnNumber = INITIAL_TURNS - nextTurnsLeft;
    const nextSurvival = survivalProb * successRate;
    const isSuccess = rollProbability(successRate);
    const failPercent = Math.round((1 - successRate) * 100);
    const successPercent = Math.round(successRate * 100);

    setTurnsLeft(nextTurnsLeft);

    if (isSuccess) {
      const newCurrentMoney = currentMoney * multiplier;
      setCurrentMoney(newCurrentMoney);
      setSurvivalProb(nextSurvival);
      setLastEvent(null);
      setHistory((prev) => [
        {
          id: `${usedTurnNumber}-${Date.now()}-${Math.random()}`,
          turn: usedTurnNumber,
          action: label,
          successPercent,
          failPercent,
          result: 'success',
          amount: newCurrentMoney,
        },
        ...prev,
      ]);
    } else {
      // Dính ô đen đủi: mất tiền ván hiện tại, nếu còn lượt thì mở ván mới từ 36đ
      setCurrentMoney(INITIAL_MONEY);
      setSurvivalProb(1);
      setLastEvent(nextTurnsLeft <= 0 ? 'finished' : 'busted');
      setHistory((prev) => [
        {
          id: `${usedTurnNumber}-${Date.now()}-${Math.random()}`,
          turn: usedTurnNumber,
          action: label,
          successPercent,
          failPercent,
          result: 'busted',
          amount: 0,
        },
        ...prev,
      ]);
    }
  };

  // Xử lý bấm Dừng lại: chuyển tiền hiện tại vào "Tiền đã kiếm được" và chơi tiếp số lượt còn lại
  const handleStop = () => {
    if (isGameOver) return;

    const nextEarned = earnedMoney + currentMoney;
    setEarnedMoney(nextEarned);
    setCurrentMoney(INITIAL_MONEY);
    setSurvivalProb(1);
    setLastEvent('banked');

    const currentTurnIndex = INITIAL_TURNS - turnsLeft + 1;
    setHistory((prev) => [
      {
        id: `stop-${currentTurnIndex}-${Date.now()}-${Math.random()}`,
        turn: currentTurnIndex,
        action: 'Dừng lại',
        result: 'banked',
        amount: currentMoney,
        totalEarned: nextEarned,
      },
      ...prev,
    ]);
  };

  // Chơi lại toàn bộ 36 lượt từ đầu
  const handleRestartAll = () => {
    setTurnsLeft(INITIAL_TURNS);
    setEarnedMoney(0);
    setCurrentMoney(INITIAL_MONEY);
    setSurvivalProb(1);
    setLastEvent(null);
    setHistory([]);
  };

  const cumulativeSurvivalPercent = (survivalProb * 100).toFixed(2);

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
        Bắt đầu cá cược, chúc ông chủ may mắn nhé
      </h1>
      <p style={{ fontSize: '16px', color: '#666', marginBottom: '24px' }}>
        Mỗi người có <strong>36 lượt</strong>. Bấm <strong>Dừng lại</strong> để cất tiền vào{' '}
        <strong>Tiền đã kiếm được</strong> và đánh tiếp số lượt còn lại.
      </p>

      {/* Thanh chỉ số trên cùng: Số lượt còn lại + Tiền đã kiếm được */}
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
            backgroundColor: '#eff6ff',
            border: '2px solid #93c5fd',
          }}
        >
          <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#1d4ed8', marginBottom: '4px' }}>
            SỐ LƯỢT CÒN LẠI
          </div>
          <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#1e3a8a' }}>
            {turnsLeft} / {INITIAL_TURNS}
          </div>
        </div>

        <div
          style={{
            padding: '18px 20px',
            borderRadius: '14px',
            backgroundColor: '#f0fdf4',
            border: '2px solid #86efac',
          }}
        >
          <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#15803d', marginBottom: '4px' }}>
            TIỀN ĐÃ KIẾM ĐƯỢC
          </div>
          <div
            style={{
              fontSize: '32px',
              fontWeight: 'bold',
              color: '#166534',
              wordBreak: 'break-word',
              overflowWrap: 'anywhere',
            }}
          >
            {formatMoney(earnedMoney)}
          </div>
        </div>
      </div>

      {/* Khu vực hiển thị Số tiền của ván hiện tại */}
      <div
        style={{
          padding: '32px 20px',
          borderRadius: '16px',
          backgroundColor: isGameOver ? '#fffbeb' : '#f8fafc',
          border: `3px solid ${isGameOver ? '#f59e0b' : '#cbd5e1'}`,
          marginBottom: '22px',
          transition: 'all 0.3s ease',
        }}
      >
        <div
          style={{
            fontSize: '15px',
            color: '#64748b',
            marginBottom: '8px',
            fontWeight: 'bold',
          }}
        >
          TIỀN VÁN HIỆN TẠI (CHƯA CHỐT)
        </div>
        <div
          style={{
            fontSize: '48px',
            fontWeight: 'bold',
            color: '#0f172a',
            wordBreak: 'break-word',
            overflowWrap: 'anywhere',
          }}
        >
          {formatMoney(currentMoney)}
        </div>

        <div
          style={{
            marginTop: '16px',
            display: 'flex',
            justifyContent: 'center',
            gap: '16px',
            flexWrap: 'wrap',
            fontSize: '14px',
            color: '#475569',
          }}
        >
          <span
            style={{
              padding: '6px 14px',
              backgroundColor: '#e0f2fe',
              color: '#0369a1',
              borderRadius: '20px',
              fontWeight: 'bold',
            }}
          >
            Tỷ lệ sống sót ván này: {cumulativeSurvivalPercent}%
          </span>
        </div>
      </div>

      {/* Thông báo trạng thái gần nhất */}
      {lastEvent === 'banked' && !isGameOver && (
        <div
          style={{
            padding: '14px 16px',
            backgroundColor: '#dcfce7',
            color: '#166534',
            borderRadius: '10px',
            marginBottom: '20px',
            fontSize: '16px',
            fontWeight: 'bold',
          }}
        >
          Đã cất tiền vào "Tiền đã kiếm được"! Ván mới bắt đầu từ {INITIAL_MONEY} đ — còn {turnsLeft} lượt.
        </div>
      )}

      {lastEvent === 'busted' && !isGameOver && (
        <div
          style={{
            padding: '14px 16px',
            backgroundColor: '#fee2e2',
            color: '#991b1b',
            borderRadius: '10px',
            marginBottom: '20px',
            fontSize: '16px',
            fontWeight: 'bold',
          }}
        >
          BÙM! Bay màu ván này. Ván mới bắt đầu lại từ {INITIAL_MONEY} đ — còn {turnsLeft} lượt.
        </div>
      )}

      {isGameOver && (
        <div
          style={{
            padding: '18px 16px',
            backgroundColor: '#fef3c7',
            color: '#92400e',
            borderRadius: '12px',
            marginBottom: '20px',
            fontSize: '18px',
            fontWeight: 'bold',
          }}
        >
          Hết 36 lượt! Tổng tiền bạn đã kiếm được là {formatMoney(earnedMoney)}.
        </div>
      )}

      {/* 3 Ô LỰA CHỌN: Gấp đôi (67%) | x1.01 (99%) | Dừng lại */}
      {!isGameOver ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '16px',
            marginBottom: '30px',
          }}
        >
          {/* Ô 1: Gấp đôi (67% thành công) */}
          <button
            onClick={() =>
              handleBet({
                label: 'Gấp đôi (x2)',
                multiplier: 2,
                successRate: 0.67,
              })
            }
            style={{
              padding: '22px 16px',
              backgroundColor: '#0070f3',
              color: 'white',
              border: 'none',
              borderRadius: '12px',
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(0, 112, 243, 0.3)',
              transition: 'transform 0.1s ease',
            }}
            onMouseDown={(e) => (e.currentTarget.style.transform = 'scale(0.97)')}
            onMouseUp={(e) => (e.currentTarget.style.transform = 'scale(1)')}
          >
            <div style={{ fontSize: '20px', fontWeight: 'bold', marginBottom: '6px' }}>
              GẤP ĐÔI (67%)
            </div>
            <div style={{ fontSize: '13px', opacity: 0.92 }}>
              67% lên {formatMoney(currentMoney * 2)} • 33% về 0đ
            </div>
          </button>

          {/* Ô 2: x1.01 (99% thành công) */}
          <button
            onClick={() =>
              handleBet({
                label: 'Nhân 1.01 (x1.01)',
                multiplier: 1.01,
                successRate: 0.99,
              })
            }
            style={{
              padding: '22px 16px',
              backgroundColor: '#f59e0b',
              color: 'white',
              border: 'none',
              borderRadius: '12px',
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(245, 158, 11, 0.3)',
              transition: 'transform 0.1s ease',
            }}
            onMouseDown={(e) => (e.currentTarget.style.transform = 'scale(0.97)')}
            onMouseUp={(e) => (e.currentTarget.style.transform = 'scale(1)')}
          >
            <div style={{ fontSize: '20px', fontWeight: 'bold', marginBottom: '6px' }}>
              x1.01 (99%)
            </div>
            <div style={{ fontSize: '13px', opacity: 0.95 }}>
              99% lên {formatMoney(currentMoney * 1.01)} • 1% về 0đ
            </div>
          </button>

          {/* Ô 3: Dừng lại (Cất tiền vào Tiền đã kiếm được & tiếp tục lượt còn lại) */}
          <button
            onClick={handleStop}
            style={{
              padding: '22px 16px',
              backgroundColor: '#22c55e',
              color: 'white',
              border: 'none',
              borderRadius: '12px',
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(34, 197, 94, 0.3)',
              transition: 'transform 0.1s ease',
            }}
            onMouseDown={(e) => (e.currentTarget.style.transform = 'scale(0.97)')}
            onMouseUp={(e) => (e.currentTarget.style.transform = 'scale(1)')}
          >
            <div style={{ fontSize: '20px', fontWeight: 'bold', marginBottom: '6px' }}>
              DỪNG LẠI
            </div>
            <div style={{ fontSize: '13px', opacity: 0.92 }}>
              Cất {formatMoney(currentMoney)} & chơi tiếp
            </div>
          </button>
        </div>
      ) : (
        <div style={{ marginBottom: '30px' }}>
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
            Chơi lại 36 lượt từ đầu
          </button>
        </div>
      )}

      {/* Lịch sử các thao tác */}
      {history.length > 0 && (
        <div style={{ textAlign: 'left', marginTop: '20px' }}>
          <h3
            style={{
              fontSize: '16px',
              color: '#334155',
              borderBottom: '2px solid #e2e8f0',
              paddingBottom: '8px',
              marginBottom: '12px',
            }}
          >
            Lịch sử ({history.length})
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
                  backgroundColor:
                    item.result === 'banked'
                      ? '#f0fdf4'
                      : item.result === 'busted'
                      ? '#fef2f2'
                      : '#f8fafc',
                  border: `1px solid ${
                    item.result === 'banked'
                      ? '#bbf7d0'
                      : item.result === 'busted'
                      ? '#fecaca'
                      : '#e2e8f0'
                  }`,
                  fontSize: '14px',
                }}
              >
                <span>
                  {item.result === 'banked' ? (
                    <>
                      <strong>Chốt ván:</strong>{' '}
                      <span style={{ color: '#16a34a', fontWeight: 'bold' }}>
                        Cất +{formatMoney(item.amount)} vào Tiền đã kiếm được
                      </span>
                    </>
                  ) : (
                    <>
                      <strong>Lượt #{item.turn} [{item.action}]:</strong>{' '}
                      {item.result === 'success' ? (
                        <span style={{ color: '#16a34a', fontWeight: 'bold' }}>
                          Thành công ({item.successPercent}%)
                        </span>
                      ) : (
                        <span style={{ color: '#dc2626', fontWeight: 'bold' }}>
                          Dính {item.failPercent}% — Bay màu ván!
                        </span>
                      )}
                    </>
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
                  {item.result === 'banked'
                    ? `Tổng: ${formatMoney(item.totalEarned)}`
                    : formatMoney(item.amount)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
