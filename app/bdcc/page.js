'use client';

import { useState } from 'react';

export default function RiskGamePage() {
  const INITIAL_MONEY = 36;

  const [money, setMoney] = useState(INITIAL_MONEY);
  const [doubleCount, setDoubleCount] = useState(0);
  const [status, setStatus] = useState('playing'); // 'playing' | 'stopped' | 'busted'
  const [history, setHistory] = useState([]);

  // Hàm RNG độc lập chuẩn xác tỷ lệ 99% thắng - 1% thua
  const roll99Percent = () => {
    if (typeof window !== 'undefined' && window.crypto) {
      const array = new Uint32Array(1);
      window.crypto.getRandomValues(array);
      const randomValue = array[0] / (0xffffffff + 1);
      return randomValue < 0.99;
    }
    return Math.random() < 0.99;
  };

  // Định dạng tiền tệ: số nhỏ giữ nguyên, số lớn chuyển sang dạng a x 10^n
  const formatMoney = (amount) => {
    if (amount === 0) return '0 đ';
    if (!Number.isFinite(amount)) return 'Vô cực đ';

    // Ngưỡng chuyển sang 10^n (ví dụ từ 1.000.000 đ trở lên; đổi thành 1e9 nếu muốn từ 1 tỷ)
    if (Math.abs(amount) >= 1e6) {
      const exponent = Math.floor(Math.log10(Math.abs(amount)));
      const mantissa = amount / Math.pow(10, exponent);
      const formattedMantissa = mantissa.toFixed(2).replace('.', ',');
      return `${formattedMantissa} × 10^${exponent} đ`;
    }

    return amount.toLocaleString('vi-VN') + ' đ';
  };

  // Xử lý bấm Gấp đôi (99% thành công)
  const handleDouble = () => {
    if (status !== 'playing') return;

    const nextCount = doubleCount + 1;
    const isSuccess = roll99Percent();

    if (isSuccess) {
      const newMoney = money * 2;
      setMoney(newMoney);
      setDoubleCount(nextCount);
      setHistory((prev) => [
        {
          step: nextCount,
          result: 'success',
          amount: newMoney,
          survivalChance: (Math.pow(0.99, nextCount) * 100).toFixed(2),
        },
        ...prev,
      ]);
    } else {
      setMoney(0);
      setDoubleCount(nextCount);
      setStatus('busted');
      setHistory((prev) => [
        {
          step: nextCount,
          result: 'busted',
          amount: 0,
          survivalChance: (Math.pow(0.99, nextCount) * 100).toFixed(2),
        },
        ...prev,
      ]);
    }
  };

  // Xử lý bấm Dừng lại (Chốt lời)
  const handleStop = () => {
    if (status !== 'playing') return;
    setStatus('stopped');
  };

  // Chơi lại từ đầu
  const handleReset = () => {
    setMoney(INITIAL_MONEY);
    setDoubleCount(0);
    setStatus('playing');
    setHistory([]);
  };

  // Xác suất sống sót tích lũy qua n lần bấm
  const cumulativeSurvival = (Math.pow(0.99, doubleCount) * 100).toFixed(2);

  return (
    <div
      style={{
        padding: '40px 20px',
        fontFamily: 'Arial, sans-serif',
        maxWidth: '800px',
        margin: '0 auto',
        textAlign: 'center',
      }}
    >
      <h1 style={{ fontSize: '32px', color: '#0070f3', marginBottom: '8px' }}>
        Bắt đầu cá cược, chúc ông chủ may mắn nhé
      </h1>
      <p style={{ fontSize: '16px', color: '#666', marginBottom: '30px' }}>
        Mỗi lần bấm có <strong>99% thành công</strong> và <strong>1% bay màu</strong>. Bạn sợ à?
      </p>

      {/* Khu vực hiển thị Số tiền trên cùng */}
      <div
        style={{
          padding: '35px 20px',
          borderRadius: '16px',
          backgroundColor:
            status === 'busted'
              ? '#fef2f2'
              : status === 'stopped'
              ? '#f0fdf4'
              : '#f8fafc',
          border: `3px solid ${
            status === 'busted'
              ? '#ef4444'
              : status === 'stopped'
              ? '#22c55e'
              : '#cbd5e1'
          }`,
          marginBottom: '25px',
          transition: 'all 0.3s ease',
        }}
      >
        <div style={{ fontSize: '15px', color: '#64748b', marginBottom: '8px', fontWeight: 'bold' }}>
          SỐ TIỀN HIỆN TẠI
        </div>
        <div
          style={{
            fontSize: '48px',
            fontWeight: 'bold',
            color:
              status === 'busted'
                ? '#dc2626'
                : status === 'stopped'
                ? '#16a34a'
                : '#0f172a',
            wordBreak: 'break-word',
            overflowWrap: 'anywhere',
          }}
        >
          {formatMoney(money)}
        </div>

        {/* Bộ đếm số lần bấm & Xác suất tích lũy */}
        <div
          style={{
            marginTop: '18px',
            display: 'flex',
            justifyContent: 'center',
            gap: '20px',
            flexWrap: 'wrap',
            fontSize: '15px',
            color: '#475569',
          }}
        >
          <span
            style={{
              padding: '6px 14px',
              backgroundColor: '#e2e8f0',
              borderRadius: '20px',
              fontWeight: 'bold',
            }}
          >
            Số lần đã bấm gấp đôi: {doubleCount}
          </span>
          <span
            style={{
              padding: '6px 14px',
              backgroundColor: '#e0f2fe',
              color: '#0369a1',
              borderRadius: '20px',
              fontWeight: 'bold',
            }}
          >
            Tỷ lệ sống sót tới mốc này: {cumulativeSurvival}%
          </span>
        </div>
      </div>

      {/* Thông báo kết quả khi Dừng hoặc Nổ */}
      {status === 'busted' && (
        <div
          style={{
            padding: '16px',
            backgroundColor: '#fee2e2',
            color: '#991b1b',
            borderRadius: '10px',
            marginBottom: '20px',
            fontSize: '18px',
            fontWeight: 'bold',
          }}
        >
          BÙM! Bạn đã dính đúng 1% đen đủi ở lần bấm thứ {doubleCount} và mất sạch tất cả!
        </div>
      )}

      {status === 'stopped' && (
        <div
          style={{
            padding: '16px',
            backgroundColor: '#dcfce7',
            color: '#166534',
            borderRadius: '10px',
            marginBottom: '20px',
            fontSize: '18px',
            fontWeight: 'bold',
          }}
        >
          Bạn sợ rồi và mang về {formatMoney(money)}.
        </div>
      )}

      {/* 2 Ô LỰA CHỌN: Gấp đôi vs Dừng */}
      {status === 'playing' ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '20px',
            marginBottom: '30px',
          }}
        >
          {/* Ô 1: Gấp đôi */}
          <button
            onClick={handleDouble}
            style={{
              padding: '24px 20px',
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
            <div style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '6px' }}>
              GẤP ĐÔI (x2)
            </div>
            <div style={{ fontSize: '14px', opacity: 0.9 }}>
              99% lên {formatMoney(money * 2)} • 1% về 0đ
            </div>
          </button>

          {/* Ô 2: Dừng */}
          <button
            onClick={handleStop}
            style={{
              padding: '24px 20px',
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
            <div style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '6px' }}>
              DỪNG LẠI
            </div>
            <div style={{ fontSize: '14px', opacity: 0.9 }}>
              An toàn mang về {formatMoney(money)}
            </div>
          </button>
        </div>
      ) : (
        <div style={{ marginBottom: '30px' }}>
          <button
            onClick={handleReset}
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
            Chơi lại từ {INITIAL_MONEY} đ
          </button>
        </div>
      )}

      {/* Lịch sử các lần bấm */}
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
            Lịch sử các lần bấm ({history.length})
          </h3>
          <div style={{ maxHeight: '260px', overflowY: 'auto' }}>
            {history.map((item) => (
              <div
                key={item.step}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '10px 14px',
                  marginBottom: '8px',
                  borderRadius: '8px',
                  backgroundColor: item.result === 'success' ? '#f8fafc' : '#fef2f2',
                  border: `1px solid ${item.result === 'success' ? '#e2e8f0' : '#fecaca'}`,
                  fontSize: '14px',
                }}
              >
                <span>
                  <strong>Lần #{item.step}:</strong>{' '}
                  {item.result === 'success' ? (
                    <span style={{ color: '#16a34a', fontWeight: 'bold' }}>Thành công (99%)</span>
                  ) : (
                    <span style={{ color: '#dc2626', fontWeight: 'bold' }}>Dính 1% — Mất trắng!</span>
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
                  {formatMoney(item.amount)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
