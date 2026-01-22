import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useStore } from '../context/StoreContext';
import { Product, Rarity, WarehouseItem } from '../types';
import { GoogleGenAI } from "@google/genai";
import {
  Sparkles, Package, Zap, Lock, Loader2, Truck, AlertCircle,
  Info, Star, Shield, Gift, HelpCircle, ShieldCheck, Eye, X,
  CheckCircle, Info as HelpIcon, BrainCircuit, Stars, Wand2, Snowflake,
  ChevronLeft, ChevronRight, Timer
} from 'lucide-react';
import { createPaymentLinkApi, checkPaymentStatusApi, cancelPaymentLinkApi } from '../api';

type Stage = 'SELECT' | 'PAYMENT_SCAN' | 'PROCESSING' | 'READY_TO_OPEN' | 'OPENING' | 'RESULT';

export const BlindBagPage = () => {
  const { addToWarehouse, shipFromWarehouse, setView, purchaseBlindBag, blindBags, products, addresses, setProfileActiveTab, currentUser, setReturnToView, showToast, blindBagHistory, warehouse, siteConfig } = useStore();
  const adviceRef = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState<Stage>('SELECT');
  const [selectedBagId, setSelectedBagId] = useState<string | null>(null);
  const [wonProduct, setWonProduct] = useState<Product | null>(null);
  const [wonWarehouseItem, setWonWarehouseItem] = useState<WarehouseItem | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [paymentData, setPaymentData] = useState<{ checkoutUrl: string; qrCode: string; orderCode: number } | null>(null);

  // AI Advisor State
  const [aiAdvice, setAiAdvice] = useState<string | null>(null);
  const [isAiThinking, setIsAiThinking] = useState(false);

  const [previewBagId, setPreviewBagId] = useState<string | null>(null);
  const [showOddsInfo, setShowOddsInfo] = useState(false);
  const [activeTab, setActiveTab] = useState<'BAGS' | 'HISTORY'>('BAGS');
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 6;
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [isLoadingBags, setIsLoadingBags] = useState(false);

  // Animation states
  const [animationPhase, setAnimationPhase] = useState<'IDLE' | 'SHAKE' | 'INTENSE' | 'FLASH'>('IDLE');

  const [showConfetti, setShowConfetti] = useState(false);

  // Timer Logic
  const [timeLeft, setTimeLeft] = useState(600); // 10 minutes in seconds

  useEffect(() => {
    if (stage === 'PAYMENT_SCAN' && timeLeft > 0) {
      const timerId = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
      return () => clearInterval(timerId);
    } else if (timeLeft === 0 && stage === 'PAYMENT_SCAN') {
      // Optional: Auto-cancel or just show expired message
      showToast('Giao dịch đã hết hạn!', 'ERROR');
      setStage('SELECT');
      setPaymentData(null);
    }
  }, [stage, timeLeft, showToast]); // Added showToast dependency for lint correctness

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  // Pity System State
  const pityCount = currentUser?.pityCount || 0;
  const PITY_LIMIT = siteConfig.pitySystem?.maxPity || 50;

  const selectedBag = blindBags.find(b => b.id === selectedBagId);
  const previewBag = blindBags.find(b => b.id === previewBagId);
  const previewProducts = previewBag ? products.filter(p => previewBag.potentialItems.includes(p.id)).sort((a, b) => (a.rarity === Rarity.S ? -1 : 1)) : [];

  const getAIAdvice = async (bagId?: string) => {
    const targetId = bagId || selectedBagId || previewBagId;
    if (!targetId) return;
    const bag = blindBags.find(b => b.id === targetId);
    if (!bag) return;

    setIsAiThinking(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: `Tôi đang ở một cửa hàng hộp bí ẩn tên là GlowHunt. 
        Tôi đang xem hộp bí ẩn "${bag.name}". 
        Số lần đếm pity hiện tại của tôi là ${pityCount} trên ${PITY_LIMIT}. 
        Tỷ lệ rơi là: Hạng S: ${bag.dropRates[Rarity.S]}%, Hạng A: ${bag.dropRates[Rarity.A]}%, Hạng B: ${bag.dropRates[Rarity.B]}%.
        Hãy đóng vai một "Cố Vấn May Mắn Vũ Trụ". Phân tích cơ hội của tôi và "năng lượng" của việc mở hộp. 
        Hãy cho tôi một lời khuyên bí ẩn, hơi mang tính khoa học và đầy khích lệ về việc tôi nên mở nó ngay bây giờ hay chờ đợi. 
        Hãy trả lời bằng tiếng Việt. Ngắn gọn nhưng chi tiết trong lập luận vũ trụ của bạn.`,
        config: {
          thinkingConfig: { thinkingBudget: 32768 }
        },
      });
      setAiAdvice(response.text);
      // Scroll to advice
      setTimeout(() => {
        adviceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);
    } catch (err) {

      setAiAdvice("Các dây vũ trụ đang rối. Hãy tin vào trực giác của bạn, nhà lữ hành.");
    } finally {
      setIsAiThinking(false);
    }
  };

  const finalizeBlindBagPurchase = async (bagId?: string) => {
    const targetBagId = bagId || selectedBagId;
    // console.log("Finalizing purchase for bag:", targetBagId);
    if (!targetBagId) return;
    setStage('PROCESSING');

    try {
      // Execute the purchase (deduct stock, randomize item, grant to user)
      const result = await purchaseBlindBag(targetBagId);

      if (result.success && result.product) {
        setWonProduct(result.product);
        // Note: addToWarehouse is already called in purchaseBlindBag, so we don't call it again
        // Just find the item in warehouse state
        const warehouseItem = warehouse.find(item => item.product.id === result.product!.id);
        if (warehouseItem) {
          setWonWarehouseItem(warehouseItem);
        }

        // Payment success, auto open
        setStage('OPENING');
        runOpeningSequence();
      } else {
        setErrorMsg(result.error || 'Giao dịch thất bại');
        setStage('SELECT');
      }
    } catch (e) {
      setErrorMsg('Lỗi kết nối');
      setStage('SELECT');
    }
  };

  const handleBuy = async (bagId: string) => {
    if (!currentUser) {
      showToast('Vui lòng đăng nhập để mua Hộp Mù', 'INFO');
      setReturnToView('BLIND_BAG');
      setView('LOGIN');
      return;
    }
    setSelectedBagId(bagId); // Set selected bag ID first

    const bag = blindBags.find(b => b.id === bagId);
    if (!bag) return;

    setErrorMsg(null);
    setAiAdvice(null);
    setStage('PROCESSING'); // Show loading while creating link

    try {
      // Create Payment Link
      const returnUrl = window.location.href; // simplified
      const cancelUrl = window.location.href;

      const data = await createPaymentLinkApi({
        orderCode: Number(Date.now().toString().slice(-6)), // Simple random order code
        amount: bag.price,
        description: `BlindBag ${bag.name}`,
        returnUrl,
        cancelUrl,
        userId: currentUser.id
      });

      setPaymentData(data);
      setStage('PAYMENT_SCAN'); // Move to QR scan stage
    } catch (e) {
      console.error(e);
      showToast('Không thể tạo thanh toán', 'ERROR');
      setStage('SELECT');
    }
  };

  const handleOpenNow = () => {
    setStage('OPENING');
    runOpeningSequence();
  };



  const runOpeningSequence = () => {
    setAnimationPhase('SHAKE');
    setTimeout(() => {
      setAnimationPhase('INTENSE');
      setTimeout(() => {
        setAnimationPhase('FLASH');
        setTimeout(() => {
          setAnimationPhase('IDLE');
          setStage('RESULT');
          setShowConfetti(true);
        }, 300);
      }, 1200);
    }, 1200);
  };

  const handleGoToWarehouse = () => setView('WAREHOUSE');
  const handleShipNow = () => {
    if (wonWarehouseItem) {
      shipFromWarehouse([wonWarehouseItem.id]);

    }
  };

  const reset = () => {
    setStage('SELECT');
    setWonProduct(null);
    setWonWarehouseItem(null);
    setSelectedBagId(null);
    setErrorMsg(null);
    setAnimationPhase('IDLE');
    setShowConfetti(false);
    setAiAdvice(null);
  };

  const getRarityColor = (rarity: string) => {
    switch (rarity) {
      case Rarity.S: return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case Rarity.A: return 'text-purple-600 bg-purple-50 border-purple-200';
      case Rarity.B: return 'text-blue-600 bg-blue-50 border-blue-200';
      default: return 'text-slate-500 bg-slate-50 border-slate-200';
    }
  };

  const Snowfall = () => (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-[70]">
      <style>
        {`
          @keyframes fall {
            0% { transform: translateY(-10vh) translateX(0px) rotate(0deg); opacity: 1; }
            100% { transform: translateY(100vh) translateX(20px) rotate(360deg); opacity: 0; }
          }
        `}
      </style>
      {[...Array(50)].map((_, i) => (
        <div
          key={i}
          className="absolute text-brand-200"
          style={{
            left: `${Math.random() * 100}%`,
            top: `-${Math.random() * 20}%`,
            animation: `fall ${2 + Math.random() * 3}s linear infinite`,
            animationDelay: `${Math.random() * 2}s`,
            opacity: 0.8
          }}
        >
          <Snowflake
            size={Math.random() * 20 + 10}
            className="text-brand-300/60"
            fill="currentColor"
          />
        </div>
      ))}
    </div>
  );

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);

    // Check for PayOS return
    const params = new URLSearchParams(window.location.search);
    const status = params.get('status');
    const orderCode = params.get('orderCode');
    const code = params.get('code'); // PayOS success code is usually "00"

    if (code === '00' || status === 'PAID') {
      // Payment Success
      // Ideally verify with BE, but for now we trust and trigger open flow
      // We need to know WHICH bag was purchased. 
      // We didn't store bagId in URL. We might need to store it in localStorage before redirect or pass as param?
      // Or simply ask user to select bag again?
      // Better: Pass bagId in returnUrl? 
      // e.g. returnUrl = ...?bagId=...
      // But for now, let's just show Success Toast and let user pick bag (or simple flow).
      // Actually, if we want to auto-open, we need bagId.

      // Let's assume we implement bagId param in next step if checking this fails, 
      // but for now, just Toast Success.
      showToast('Thanh toán thành công! Hãy mở hộp ngay.', 'SUCCESS');

      // Clear params
      window.history.replaceState({}, document.title, window.location.pathname);
    } else if (status === 'CANCELLED' || code === '01') {
      showToast('Đã hủy thanh toán', 'ERROR');
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  // POLLING: Check Payment Status
  const selectedBagIdRef = useRef(selectedBagId);
  useEffect(() => {
    selectedBagIdRef.current = selectedBagId;
  }, [selectedBagId]);

  const handlePaymentScanComplete = useCallback(async () => {
    // console.log("Handling payment completion. SelectedBagId:", selectedBagIdRef.current);
    if (!selectedBagIdRef.current) return;
    await finalizeBlindBagPurchase(selectedBagIdRef.current);
  }, []);

  useEffect(() => {
    let intervalId: any;
    if (stage === 'PAYMENT_SCAN' && paymentData?.orderCode) {
      // console.log("Starting polling for order:", paymentData.orderCode);
      intervalId = setInterval(async () => {
        try {
          const statusData = await checkPaymentStatusApi(paymentData.orderCode);
          // console.log("Poll status:", statusData);
          if (statusData.status === 'PAID') {
            clearInterval(intervalId);
            showToast('Thanh toán thành công!', 'SUCCESS');
            handlePaymentScanComplete(); // Trigger open
          } else if (statusData.status === 'EXPIRED') {
            clearInterval(intervalId);
            showToast('Giao dịch đã hết hạn!', 'ERROR');
            setStage('SELECT');
            setPaymentData(null);
          }
        } catch (e) {
          console.error("Polling error", e);
        }
      }, 2000); // Poll every 2 seconds
    }
    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [stage, paymentData, showToast, handlePaymentScanComplete]);

  const handleManualCancel = async () => {
    if (paymentData?.orderCode) {
      try {
        await cancelPaymentLinkApi(paymentData.orderCode);
        showToast('Đã hủy giao dịch', 'INFO');
      } catch (e) {
        console.error("Manual cancel failed", e);
      }
    }
    setStage('SELECT');
    setPaymentData(null);
  };

  // Simulate loading when switching to history tab or changing page
  useEffect(() => {
    if (activeTab === 'HISTORY' && blindBagHistory.length > 0) {
      setIsLoadingHistory(true);
      const timer = setTimeout(() => setIsLoadingHistory(false), 400);
      return () => clearTimeout(timer);
    }
  }, [activeTab, currentPage]);

  // Simulate loading when switching to bags tab
  useEffect(() => {
    if (activeTab === 'BAGS' && blindBags.length > 0) {
      setIsLoadingBags(true);
      const timer = setTimeout(() => setIsLoadingBags(false), 400);
      return () => clearTimeout(timer);
    }
  }, [activeTab]);

  if (stage === 'SELECT') {
    return (
      <div className="max-w-7xl mx-auto px-4 py-4 sm:py-6 relative animate-fade-in">
        <div className="text-center mb-6 sm:mb-8">
          <div className="inline-flex items-center px-3 py-1 mb-3 sm:mb-4 bg-brand-50 border border-brand-100 rounded-full text-brand-600 font-bold text-xs sm:text-sm">
            <Sparkles className="w-3 h-3 sm:w-4 sm:h-4 mr-1.5 sm:mr-2 animate-sparkle" /> Phần Thưởng Độc Quyền
          </div>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-slate-900 mb-3 sm:mb-4 tracking-tight">
            <span className="text-brand-600">Hộp Mù</span> Bí Ẩn
          </h1>

          <div className="max-w-md mx-auto bg-white rounded-xl sm:rounded-2xl shadow-xl border border-slate-100 p-4 sm:p-5 relative group overflow-hidden">
            <div className="absolute top-0 left-0 w-1 h-full bg-brand-500"></div>
            <div className="flex justify-between items-end mb-2 sm:mb-3">
              <div className="text-left">
                <span className="text-xs sm:text-sm font-black text-slate-800 flex items-center uppercase tracking-wider">
                  <Zap className="w-3 h-3 sm:w-4 sm:h-4 mr-1 text-yellow-500 fill-yellow-500" /> Tiến Trình May Mắn
                </span>
                <p className="text-[9px] sm:text-[10px] text-slate-400 font-bold uppercase">Chuỗi Mở: {pityCount}</p>
              </div>
              <div className="text-right">
                <span className="text-[10px] sm:text-xs font-black text-brand-600 bg-brand-50 px-1.5 sm:px-2 py-0.5 rounded-md">
                  {PITY_LIMIT - pityCount} CÒN LẠI
                </span>
              </div>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-3 sm:h-4 overflow-hidden shadow-inner p-0.5 border border-slate-200">
              <div
                className="bg-gradient-to-r from-brand-500 via-purple-500 to-pink-500 h-full rounded-full transition-all duration-1000 relative"
                style={{ width: `${(pityCount / PITY_LIMIT) * 100}%` }}
              >
                <div className="absolute inset-0 bg-white/20 animate-shimmer" style={{ backgroundSize: '1000px 100%' }}></div>
              </div>
            </div>
            <div className="flex justify-between mt-2 sm:mt-3">
              <p className="text-[9px] sm:text-[10px] text-slate-400 font-medium">Đảm bảo <span className="text-purple-600 font-bold italic">EPIC+</span> tại {PITY_LIMIT}</p>
              <button
                onClick={() => setShowOddsInfo(true)}
                className="text-[9px] sm:text-[10px] text-brand-600 font-bold hover:underline flex items-center"
              >
                <HelpIcon className="w-3 h-3 mr-0.5" /> CÁCH HOẠT ĐỘNG
              </button>
            </div>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex justify-center mb-6 sm:mb-8 px-4">
          <div className="inline-flex bg-white rounded-xl sm:rounded-2xl p-1 sm:p-1.5 shadow-lg border border-slate-200 w-full sm:w-auto">
            <button
              onClick={() => setActiveTab('BAGS')}
              className={`flex-1 sm:flex-none px-3 sm:px-6 md:px-8 py-2 sm:py-3 rounded-lg sm:rounded-xl font-bold text-xs sm:text-sm transition-all ${activeTab === 'BAGS'
                ? 'bg-brand-600 text-white shadow-lg'
                : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              <Package className="w-3 h-3 sm:w-4 sm:h-4 inline-block mr-1 sm:mr-2" />
              <span className="hidden sm:inline">XEM TRƯỚC ĐỢT DROP</span>
              <span className="sm:hidden">ĐỢT DROP</span>
            </button>
            <button
              onClick={() => setActiveTab('HISTORY')}
              className={`flex-1 sm:flex-none px-3 sm:px-6 md:px-8 py-2 sm:py-3 rounded-lg sm:rounded-xl font-bold text-xs sm:text-sm transition-all ${activeTab === 'HISTORY'
                ? 'bg-brand-600 text-white shadow-lg'
                : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              <Gift className="w-3 h-3 sm:w-4 sm:h-4 inline-block mr-1 sm:mr-2" />
              <span className="hidden sm:inline">LỊCH SỬ MỞ HỘP</span>
              <span className="sm:hidden">LỊCH SỬ</span>
            </button>
          </div>
        </div>

        {/* Blind Bags Grid */}
        {activeTab === 'BAGS' && (
          isLoadingBags ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 lg:gap-12 max-w-5xl mx-auto px-4 sm:px-0">
              {Array.from({ length: 2 }).map((_, i) => (
                <div key={i} className="bg-white rounded-2xl sm:rounded-[2rem] shadow-2xl overflow-hidden border border-slate-100 animate-pulse">
                  <div className="h-48 sm:h-56 md:h-64 lg:h-72 bg-slate-200"></div>
                  <div className="p-4 sm:p-6 md:p-8">
                    <div className="h-4 bg-slate-200 rounded mb-4 w-3/4"></div>
                    <div className="h-3 bg-slate-200 rounded mb-6 w-full"></div>
                    <div className="space-y-3 mb-6">
                      <div className="h-2 bg-slate-200 rounded w-full"></div>
                      <div className="h-2 bg-slate-200 rounded w-full"></div>
                      <div className="h-2 bg-slate-200 rounded w-full"></div>
                    </div>
                    <div className="flex gap-3">
                      <div className="w-14 h-14 bg-slate-200 rounded-xl"></div>
                      <div className="flex-1 h-14 bg-slate-200 rounded-xl"></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 lg:gap-12 max-w-5xl mx-auto px-4 sm:px-0">
              {blindBags.map(bag => (
                <div key={bag.id} className="bg-white rounded-2xl sm:rounded-[2rem] shadow-2xl overflow-hidden border border-slate-100 flex flex-col group/card hover:scale-[1.02] transition-all duration-500">
                  <div className="h-48 sm:h-56 md:h-64 lg:h-72 overflow-hidden relative">
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-slate-900/40 to-transparent z-10" />
                    <img src={bag.image} alt={bag.name} className="w-full h-full object-cover transition-transform duration-1000 group-hover/card:scale-110" />
                    <div className="absolute top-3 sm:top-6 right-3 sm:right-6 z-20">
                      <div className="bg-white/95 backdrop-blur-md p-1.5 sm:p-2.5 rounded-xl sm:rounded-2xl shadow-xl flex items-center space-x-1 sm:space-x-2 border border-white">
                        <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5 text-green-500" />
                        <span className="text-[8px] sm:text-[10px] font-black text-slate-800 uppercase tracking-tighter">Xác Minh</span>
                      </div>
                    </div>
                    <div className="absolute bottom-3 sm:bottom-6 left-3 sm:left-6 right-3 sm:right-6 z-20 text-white">
                      <h3 className="text-xl sm:text-2xl md:text-3xl font-black tracking-tight drop-shadow-lg mb-1">{bag.name}</h3>
                      <div className="flex items-center justify-between">
                        <div className="flex items-baseline space-x-1">
                          <span className="text-lg sm:text-xl md:text-2xl font-black text-white">{bag.price.toLocaleString()}</span>
                          <span className="text-xs sm:text-sm font-bold opacity-75">VND</span>
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            getAIAdvice(bag.id);
                          }}
                          className="bg-brand-500/80 backdrop-blur-md hover:bg-brand-600 p-1.5 sm:p-2 rounded-lg sm:rounded-xl transition-all"
                          title="Nhận lời khuyên từ vũ trụ AI"
                        >
                          <BrainCircuit className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 sm:p-6 md:p-8 flex-1 flex flex-col bg-white">
                    <p className="text-slate-500 text-sm mb-4 sm:mb-6 leading-relaxed italic">
                      "{bag.description}"
                    </p>
                    <div className="mb-4 sm:mb-6">
                      <div className="flex items-center justify-between mb-2 sm:mb-3">
                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Phân Phối Tỷ Lệ</h4>
                        <div className="h-px flex-1 mx-4 bg-slate-100"></div>
                      </div>
                      <div className="space-y-2 sm:space-y-3">
                        {bag.dropRates && Object.entries(bag.dropRates).map(([rarity, rate]) => (
                          <div key={rarity} className="flex flex-col">
                            <div className="flex justify-between items-center text-[10px] font-black uppercase mb-1">
                              <span className={getRarityColor(rarity).split(' ')[0]}>{rarity}</span>
                              <span className="text-slate-400">{rate}%</span>
                            </div>
                            <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${rarity === Rarity.S ? 'bg-yellow-400' : rarity === Rarity.A ? 'bg-purple-500' : rarity === Rarity.B ? 'bg-blue-500' : 'bg-slate-300'}`}
                                style={{ width: `${rate}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="mt-auto flex space-x-2 sm:space-x-3">
                      <button onClick={() => setPreviewBagId(bag.id)} className="flex-shrink-0 w-12 h-12 sm:w-14 sm:h-14 flex items-center justify-center bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl sm:rounded-2xl transition-all">
                        <Eye className="w-5 h-5 sm:w-6 sm:h-6" />
                      </button>
                      <button
                        onClick={() => handleBuy(bag.id)}
                        disabled={bag.stock <= 0}
                        className={`flex-1 h-12 sm:h-14 rounded-xl sm:rounded-2xl font-black shadow-2xl transition-all flex items-center justify-center text-base sm:text-lg active:scale-95 group ${bag.stock > 0 ? 'bg-slate-900 hover:bg-brand-600 text-white' : 'bg-slate-200 text-slate-400 cursor-not-allowed'}`}
                      >
                        {bag.stock > 0 ? (<><Zap className="w-4 h-4 sm:w-5 sm:h-5 mr-2 sm:mr-3 group-hover:text-yellow-300 fill-current" /> Mua & Mở Ngay</>) : "Hết Hàng"}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {/* History Section */}
        {activeTab === 'HISTORY' && (
          <div className="max-w-5xl mx-auto px-4 sm:px-0">
            {isLoadingHistory ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="bg-white rounded-xl sm:rounded-2xl shadow-sm border border-slate-200 overflow-hidden animate-pulse">
                    <div className="flex flex-col p-3 sm:p-4">
                      <div className="w-full aspect-square rounded-lg sm:rounded-xl bg-slate-200 mb-3"></div>
                      <div className="h-4 bg-slate-200 rounded mb-2 w-3/4"></div>
                      <div className="h-3 bg-slate-200 rounded mb-2 w-1/2"></div>
                      <div className="h-3 bg-slate-200 rounded w-2/3"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : blindBagHistory.length === 0 ? (
              <div className="text-center py-12 sm:py-20">
                <div className="inline-flex items-center justify-center w-16 h-16 sm:w-24 sm:h-24 bg-slate-100 rounded-full mb-4 sm:mb-6">
                  <Gift className="w-8 h-8 sm:w-12 sm:h-12 text-slate-400" />
                </div>
                <h3 className="text-xl sm:text-2xl font-black text-slate-900 mb-2">Chưa Có Lịch Sử</h3>
                <p className="text-sm sm:text-base text-slate-500 mb-6 sm:mb-8 px-4">Bạn chưa mở hộp mù nào. Hãy thử vận may của bạn!</p>
                <button
                  onClick={() => setActiveTab('BAGS')}
                  className="bg-brand-600 text-white px-6 sm:px-8 py-2.5 sm:py-3 rounded-xl font-bold text-sm sm:text-base hover:bg-brand-700 transition-all"
                >
                  Khám Phá Hộp Mù
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                  {blindBagHistory
                    .slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE)
                    .map((history) => (
                      <div key={history.id} className="bg-white rounded-xl sm:rounded-2xl shadow-sm border border-slate-200 overflow-hidden hover:shadow-md transition-all">
                        <div className="flex flex-col p-3 sm:p-4">
                          {/* Product Image */}
                          <div className="w-full aspect-square rounded-lg sm:rounded-xl overflow-hidden flex-shrink-0 bg-slate-100 mb-3 relative">
                            <img
                              src={history.productImage}
                              alt={history.productName}
                              className="w-full h-full object-cover"
                            />
                            {/* Rarity Badge on Image */}
                            <div className="absolute top-2 left-2">
                              <span className={`text-[10px] sm:text-xs font-black px-2 sm:px-3 py-0.5 sm:py-1 rounded-md sm:rounded-lg uppercase tracking-wide border inline-block backdrop-blur-sm ${history.rarity === 'Huyền Thoại' ? 'bg-yellow-50/90 text-yellow-700 border-yellow-200' :
                                history.rarity === 'Sử Thi' ? 'bg-purple-50/90 text-purple-700 border-purple-200' :
                                  history.rarity === 'Hiếm' ? 'bg-blue-50/90 text-blue-700 border-blue-200' :
                                    'bg-slate-50/90 text-slate-700 border-slate-200'
                                }`}>
                                {history.rarity}
                              </span>
                            </div>
                          </div>

                          {/* Product Info */}
                          <div className="flex-1 min-w-0">
                            <h4 className="font-bold text-slate-900 text-sm sm:text-base mb-1 line-clamp-2">{history.productName}</h4>
                            <p className="text-xs text-slate-500 mb-2 line-clamp-1">Từ hộp: <span className="font-semibold text-brand-600">{history.bagName}</span></p>
                            <span className="text-[10px] sm:text-xs text-slate-400 font-medium block">
                              {new Date(history.openedAt).toLocaleDateString('vi-VN', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                </div>

                {/* Pagination */}
                {blindBagHistory.length > ITEMS_PER_PAGE && (
                  <div className="flex justify-center items-center gap-2 mt-6">
                    <button
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      disabled={currentPage === 1}
                      className="px-3 sm:px-4 py-2 rounded-lg bg-white border border-slate-200 text-slate-700 font-semibold text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50 transition-all"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>

                    <div className="flex gap-1 sm:gap-2">
                      {Array.from({ length: Math.ceil(blindBagHistory.length / ITEMS_PER_PAGE) }, (_, i) => i + 1).map(page => (
                        <button
                          key={page}
                          onClick={() => setCurrentPage(page)}
                          className={`w-8 h-8 sm:w-10 sm:h-10 rounded-lg font-bold text-sm transition-all ${currentPage === page
                            ? 'bg-brand-600 text-white shadow-lg'
                            : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                            }`}
                        >
                          {page}
                        </button>
                      ))}
                    </div>

                    <button
                      onClick={() => setCurrentPage(prev => Math.min(Math.ceil(blindBagHistory.length / ITEMS_PER_PAGE), prev + 1))}
                      disabled={currentPage === Math.ceil(blindBagHistory.length / ITEMS_PER_PAGE)}
                      className="px-3 sm:px-4 py-2 rounded-lg bg-white border border-slate-200 text-slate-700 font-semibold text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50 transition-all"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* AI Cosmic Advisor UI */}
        {aiAdvice && (
          <div ref={adviceRef} className="max-w-2xl mx-auto mt-12 animate-pop">
            <div className="bg-gradient-to-br from-indigo-900 to-purple-900 rounded-[2.5rem] p-8 shadow-2xl border border-indigo-500/30 text-white relative overflow-hidden">
              <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
                <Stars className="w-24 h-24" />
              </div>
              <div className="flex items-center mb-6 relative z-10">
                <div className="bg-brand-500 p-3 rounded-2xl mr-4 shadow-lg animate-pulse">
                  <Wand2 className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-black uppercase tracking-tighter">Lời Khuyên Từ Cố Vấn Vũ Trụ</h3>
                  <p className="text-[10px] text-brand-300 font-bold uppercase tracking-widest">Công cụ suy luận bằng trí tuệ nhân tạo</p>
                </div>
                <button onClick={() => setAiAdvice(null)} className="ml-auto text-white/50 hover:text-white"><X className="w-5 h-5" /></button>
              </div>
              <div className="text-slate-200 text-sm leading-relaxed italic mb-4">
                {aiAdvice}
              </div>
              <div className="h-1 w-full bg-white/10 rounded-full overflow-hidden">
                <div className="h-full bg-brand-400 animate-shimmer" style={{ width: '100%', backgroundSize: '1000px 100%' }}></div>
              </div>
            </div>
          </div>
        )}

        {isAiThinking && (
          <div ref={adviceRef} className="max-w-md mx-auto mt-12 text-center animate-fade-in">
            <div className="inline-flex flex-col items-center">
              <BrainCircuit className="w-12 h-12 text-brand-600 animate-pulse mb-4" />
              <p className="text-sm font-black text-slate-500 uppercase tracking-[0.2em]">Đang Phân Tích Các Luồng Xác Suất...</p>
              <div className="flex space-x-1 mt-2">
                <div className="w-1.5 h-1.5 bg-brand-500 rounded-full animate-bounce"></div>
                <div className="w-1.5 h-1.5 bg-brand-500 rounded-full animate-bounce delay-100"></div>
                <div className="w-1.5 h-1.5 bg-brand-500 rounded-full animate-bounce delay-200"></div>
              </div>
            </div>
          </div>
        )}
        {/* Preview Modal */}
        {mounted && previewBagId && previewBag && createPortal(
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md">
            <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col relative overflow-hidden">
              {/* Header */}
              <div className="p-6 sm:p-8 border-b border-slate-100 flex justify-between items-start bg-slate-50/50">
                <div>
                  <div className="flex items-center space-x-3 mb-2">
                    <span className="bg-brand-100 text-brand-700 text-xs font-black px-2 py-1 rounded-lg uppercase tracking-wider">Xem Trước Đợt Drop</span>
                    <span className="text-slate-400 text-xs font-bold uppercase tracking-widest">{previewProducts.length} Vật Phẩm</span>
                  </div>
                  <h2 className="text-3xl font-black text-slate-900">{previewBag.name}</h2>
                </div>
                <button
                  onClick={() => setPreviewBagId(null)}
                  className="p-2 bg-white/10 hover:bg-white/20 text-slate-400 hover:text-slate-600 rounded-full transition-colors shadow-sm border border-slate-100"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              {/* Content */}
              <div className="overflow-y-auto p-6 sm:p-8 bg-slate-50/30">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {previewProducts.map((product) => (
                    <div key={product.id} className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 flex items-center space-x-4 group hover:shadow-md transition-all hover:border-brand-100 hover:translate-y-[-2px]">
                      <div className="relative w-20 h-20 rounded-xl overflow-hidden flex-shrink-0 bg-slate-100">
                        <img src={product.image} alt={product.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start mb-1">
                          <span className={`text-[10px] font-black px-2 py-0.5 rounded-md uppercase tracking-wide border ${product.rarity === Rarity.S ? 'bg-yellow-50 text-yellow-700 border-yellow-100' :
                            product.rarity === Rarity.A ? 'bg-purple-50 text-purple-700 border-purple-100' :
                              'bg-blue-50 text-blue-700 border-blue-100'
                            }`}>
                            {product.rarity} Tier
                          </span>
                          <span className="text-xs font-bold text-slate-400">{product.price.toLocaleString()} đ</span>
                        </div>
                        <h4 className="font-bold text-slate-900 truncate text-sm mb-0.5" title={product.name}>{product.name}</h4>
                        <p className="text-xs text-slate-500 truncate">{product.brand}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Footer */}
              <div className="p-6 border-t border-slate-100 bg-white flex justify-between items-center z-10">
                <div className="text-xs text-slate-400 font-medium">
                  * Tỷ lệ rơi: <span className="text-yellow-600 font-bold">S ({previewBag.dropRates[Rarity.S]}%)</span> • <span className="text-purple-600 font-bold">A ({previewBag.dropRates[Rarity.A]}%)</span> • <span className="text-blue-600 font-bold">B ({previewBag.dropRates[Rarity.B]}%)</span>
                </div>
                <button
                  onClick={() => {
                    setPreviewBagId(null);
                    handleBuy(previewBag.id);
                  }}
                  className="bg-slate-900 text-white px-8 py-3 rounded-xl font-black shadow-lg hover:bg-brand-600 hover:shadow-brand-500/25 transition-all text-sm uppercase tracking-wider flex items-center"
                >
                  <Zap className="w-4 h-4 mr-2 text-yellow-400 fill-current" />
                  Mua Ngay - {previewBag.price.toLocaleString()} đ
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

        {/* How It Works Modal */}
        {showOddsInfo && createPortal(
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md animate-fade-in">
            <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto relative animate-pop">
              <div className="sticky top-0 bg-white/95 backdrop-blur-sm border-b border-slate-100 p-6 flex justify-between items-center z-10">
                <h3 className="text-xl font-black text-slate-800 uppercase tracking-wide flex items-center">
                  <Zap className="w-6 h-6 mr-2 text-yellow-500 fill-yellow-500" />
                  Cơ Chế Bảo Hiểm (Pity)
                </h3>
                <button onClick={() => setShowOddsInfo(false)} className="p-2 bg-slate-100 rounded-full hover:bg-slate-200 transition-colors">
                  <X className="w-5 h-5 text-slate-500" />
                </button>
              </div>

              <div className="p-8 space-y-8">
                {/* Visual Explainer */}
                <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-sm font-bold text-slate-500 uppercase">Tiến Độ Hiện Tại</span>
                    <span className="text-sm font-black text-brand-600 bg-brand-50 px-3 py-1 rounded-lg">
                      {pityCount} / {PITY_LIMIT}
                    </span>
                  </div>
                  <div className="w-full bg-white rounded-full h-6 overflow-hidden shadow-inner border border-slate-200 mb-2">
                    <div
                      className="bg-brand-500 h-full rounded-full transition-all duration-1000 relative"
                      style={{ width: `${(pityCount / PITY_LIMIT) * 100}%` }}
                    >
                      <div className="absolute inset-0 bg-white/20 animate-shimmer" style={{ backgroundSize: '1000px 100%' }}></div>
                    </div>
                  </div>
                  <p className="text-xs text-slate-400 text-center font-medium italic">
                    Chỉ còn {Math.max(0, PITY_LIMIT - pityCount)} lượt mở nữa để nhận ĐẢM BẢO!
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <div className="w-12 h-12 bg-yellow-100 rounded-2xl flex items-center justify-center mb-2">
                      <ShieldCheck className="w-6 h-6 text-yellow-600" />
                    </div>
                    <h4 className="font-bold text-slate-900">100% Đảm Bảo</h4>
                    <p className="text-sm text-slate-500 leading-relaxed">
                      Nếu bạn không nhận được vật phẩm hiếm sau <span className="font-bold text-slate-900">{PITY_LIMIT - 1}</span> lần mở liên tiếp, lần thứ <span className="font-bold text-brand-600">{PITY_LIMIT}</span> chắc chắn sẽ là một vật phẩm <span className="font-bold text-purple-600">Sử Thi trở lên</span>.
                    </p>
                  </div>
                  <div className="space-y-3">
                    <div className="w-12 h-12 bg-blue-100 rounded-2xl flex items-center justify-center mb-2">
                      <TrendingUp className="w-6 h-6 text-blue-600" />
                    </div>
                    <h4 className="font-bold text-slate-900">Cộng Dồn Vĩnh Viễn</h4>
                    <p className="text-sm text-slate-500 leading-relaxed">
                      Số lần mở của bạn được <span className="font-bold text-slate-900">lưu giữ mãi mãi</span>. Kể cả khi bạn thoát ứng dụng hay chuyển sang mua loại hộp khác, tiến trình vẫn được bảo lưu.
                    </p>
                  </div>
                </div>

                <div className="bg-brand-50 border border-brand-100 rounded-2xl p-6">
                  <h4 className="flex items-center text-brand-800 font-bold mb-3">
                    <Info className="w-5 h-5 mr-2" />
                    Lưu Ý Quan Trọng
                  </h4>
                  <ul className="space-y-2">
                    <li className="flex items-start text-sm text-brand-700/80">
                      <div className="w-1.5 h-1.5 bg-brand-400 rounded-full mt-2 mr-3 flex-shrink-0"></div>
                      Khi bạn nhận được vật phẩm hiếm ({siteConfig.pitySystem?.guaranteedRarity}+), bộ đếm sẽ được đặt lại về 0.
                    </li>
                    <li className="flex items-start text-sm text-brand-700/80">
                      <div className="w-1.5 h-1.5 bg-brand-400 rounded-full mt-2 mr-3 flex-shrink-0"></div>
                      Bảo hiểm này áp dụng chung cho tất cả các loại Hộp Mù trong cửa hàng.
                    </li>
                  </ul>
                </div>
              </div>

              <div className="p-6 border-t border-slate-100 bg-slate-50 flex justify-end">
                <button
                  onClick={() => setShowOddsInfo(false)}
                  className="bg-slate-900 text-white px-8 py-3 rounded-xl font-bold hover:bg-slate-800 transition-all shadow-lg active:scale-95"
                >
                  Đã Hiểu
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
      </div>
    );
  }

  if (stage === 'PAYMENT_SCAN' && selectedBag) {
    return (
      <div className="fixed inset-0 z-[100] bg-slate-900/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
        <div className="bg-white w-full max-w-md rounded-[2rem] shadow-2xl overflow-hidden relative animate-pop">
          <div className="bg-brand-600 p-6 text-center">
            <h2 className="text-white text-xl font-black uppercase tracking-widest">Thanh Toán QR</h2>
            <p className="text-brand-100 text-xs mt-1">Quét mã để thanh toán an toàn</p>
          </div>
          <div className="p-8 flex flex-col items-center">
            <div className="bg-white p-4 rounded-xl shadow-inner border border-slate-200 mb-6">
              {paymentData?.qrCode ? (
                <div className="flex flex-col items-center">
                  <div className="flex items-center justify-center space-x-2 text-orange-500 font-bold mb-3 bg-orange-50 py-1.5 px-3 rounded-lg border border-orange-100">
                    <Timer className="w-4 h-4 animate-pulse" />
                    <span className="text-sm">Hết hạn sau {formatTime(timeLeft)}</span>
                  </div>
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(paymentData.qrCode)}`}
                    alt="QR Code"
                    className="w-48 h-48 object-contain mb-2 p-2 bg-white rounded-lg border border-slate-100"
                  />
                  <p className="text-sm text-slate-500 text-center">Quét mã bằng ứng dụng ngân hàng</p>
                </div>
              ) : (
                <div className="w-48 h-48 bg-slate-900 flex items-center justify-center text-white text-xs rounded-lg">
                  <Loader2 className="w-8 h-8 animate-spin" />
                </div>
              )}
            </div>

            <div className="text-center mb-8">
              <div className="text-2xl font-black text-slate-800 tracking-tight">{new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(selectedBag.price)}</div>
              <p className="text-slate-500 text-sm mt-1">Tự động xác nhận sau khi quét</p>
            </div>

            <div className="w-full flex gap-3">
              <button
                onClick={handleManualCancel}
                className="flex-1 py-3 text-slate-500 font-bold hover:bg-slate-50 rounded-xl transition-colors border border-transparent hover:border-slate-200"
              >
                Hủy Giao Dịch
              </button>
              {paymentData && (
                <a href={paymentData.checkoutUrl} target="_blank" rel="noopener noreferrer" className="flex-[2] py-3 bg-brand-600 text-white font-bold rounded-xl shadow-lg hover:bg-brand-700 transition-all active:scale-95 flex items-center justify-center">
                  Mở Trang Thanh Toán
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (stage === 'READY_TO_OPEN' && selectedBag) {
    return (
      <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
        <div className="bg-white w-full max-w-lg rounded-[2rem] shadow-2xl border border-white/20 overflow-hidden relative animate-pop">
          {/* Header Background */}
          <div className="absolute top-0 left-0 w-full h-32 bg-slate-900">
            <div className="absolute inset-0 bg-brand-500/10"></div>
            <div className="absolute -bottom-16 -right-16 w-64 h-64 bg-brand-500/20 rounded-full blur-3xl"></div>
          </div>

          <div className="relative pt-8 px-8 pb-8">
            <button
              onClick={() => setStage('SELECT')}
              className="absolute top-4 right-4 p-2 bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors backdrop-blur-sm z-10"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="bg-white rounded-[1.5rem] p-2 shadow-xl mb-6 mx-auto w-40 h-40 relative rotate-3 hover:rotate-0 transition-transform duration-500">
              <img
                src={selectedBag.image}
                alt={selectedBag.name}
                className="w-full h-full object-cover rounded-[1.2rem]"
              />
              <div className="absolute -bottom-3 -right-3 bg-brand-500 text-white text-xs font-black px-3 py-1 rounded-lg shadow-lg border-2 border-white transform rotate-6">
                {selectedBag.price.toLocaleString()} đ
              </div>
            </div>

            <div className="text-center mb-8">
              <div className="inline-flex items-center px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-bold mb-4 animate-bounce">
                <CheckCircle className="w-4 h-4 mr-1" /> Thanh Toán Thành Công
              </div>
              <p className="text-brand-600 font-black uppercase tracking-widest text-xs mb-2">Sẵn Sàng Để Mở</p>
              <h2 className="text-3xl font-black text-slate-900 leading-tight mb-2">{selectedBag.name}</h2>
            </div>

            <div className="bg-slate-50 rounded-2xl p-4 mb-8 border border-slate-100">
              <div className="flex justify-between items-center mb-2">
                <span className="text-slate-500 font-medium text-sm">Đơn giá</span>
                <span className="text-slate-900 font-bold">{selectedBag.price.toLocaleString()} VND</span>
              </div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-slate-500 font-medium text-sm">Phí dịch vụ</span>
                <span className="text-emerald-600 font-bold">Miễn phí</span>
              </div>
              <div className="h-px bg-slate-200 my-3"></div>
              <div className="flex justify-between items-center">
                <span className="text-slate-900 font-black">Tổng thanh toán</span>
                <span className="text-brand-600 font-black text-xl">{selectedBag.price.toLocaleString()} VND</span>
              </div>
            </div>

            {errorMsg && (
              <div className="mb-6 bg-red-50 border border-red-100 text-red-600 p-3 rounded-xl flex items-center text-sm font-medium animate-shake">
                <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0" />
                {errorMsg}
              </div>
            )}

            <div className="flex space-x-3">
              <button
                onClick={() => setStage('SELECT')}
                className="flex-1 py-4 rounded-xl font-bold text-slate-500 hover:bg-slate-100 transition-colors"
              >
                Hủy bỏ
              </button>
              <button
                onClick={handleOpenNow}
                className="flex-[2] py-4 bg-slate-900 text-white rounded-xl font-black shadow-xl hover:bg-brand-600 hover:shadow-brand-500/30 hover:-translate-y-1 transition-all flex items-center justify-center group"
              >
                <span>MỞ NGAY LẬP TỨC</span>
                <Gift className="w-5 h-5 ml-2 group-hover:animate-bounce" />
              </button>
            </div>

            <p className="text-center mt-6 text-[10px] text-slate-400 font-medium uppercase tracking-widest flex items-center justify-center gap-1 opacity-70">
              <ShieldCheck className="w-3 h-3" /> Thanh toán an toàn & bảo mật
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (stage === 'PROCESSING') {
    return (
      <div className="fixed inset-0 z-[100] bg-slate-900/80 backdrop-blur-md flex flex-col items-center justify-center p-4 animate-fade-in">
        <Loader2 className="w-16 h-16 text-brand-500 animate-spin mb-6" />
        <h2 className="text-2xl font-black text-white uppercase tracking-widest animate-pulse">Đang Xử Lý Thanh Toán...</h2>
        <p className="text-slate-400 text-sm mt-2 font-medium">Vui lòng không tắt trình duyệt</p>
      </div>
    );
  }

  if (stage === 'OPENING') {
    return (
      <div className="fixed inset-0 z-[110] bg-slate-950 flex flex-col items-center justify-center overflow-hidden">
        <div className={`absolute inset-0 bg-white pointer-events-none transition-opacity duration-300 ease-out z-[130] ${animationPhase === 'FLASH' ? 'opacity-100' : 'opacity-0'}`} />
        <div className={`absolute inset-0 bg-brand-500 pointer-events-none transition-opacity duration-150 ease-out z-[130] ${animationPhase === 'FLASH' ? 'opacity-30 mix-blend-screen' : 'opacity-0'}`} />

        <div className="relative z-[120] flex flex-col items-center">
          <div className={`relative w-80 h-80 mb-16 transition-all duration-100 ${animationPhase === 'SHAKE' ? 'animate-shake' :
            animationPhase === 'INTENSE' ? 'animate-intense-shake scale-110' : ''
            }`}>
            <div className={`absolute inset-0 rounded-[4rem] blur-[120px] transition-all duration-1000 ${animationPhase === 'INTENSE' ? 'bg-brand-500 opacity-80 scale-150' : 'bg-brand-600 opacity-20'
              }`}></div>

            <div className={`relative w-full h-full bg-slate-900 rounded-[3.5rem] shadow-[0_50px_100px_-20px_rgba(0,0,0,0.8)] flex items-center justify-center border-[12px] transition-all duration-500 ${animationPhase === 'INTENSE' ? 'border-brand-500 shadow-brand-600/60' : 'border-slate-800'
              }`}>
              <Package className={`w-32 h-32 transition-colors duration-500 ${animationPhase === 'INTENSE' ? 'text-brand-500' : 'text-slate-700'
                }`} />

              {(animationPhase === 'SHAKE' || animationPhase === 'INTENSE') && (
                <div className="absolute inset-0">
                  <div className="absolute inset-0 border-4 border-brand-400/50 rounded-[3.5rem] animate-pulse"></div>
                  <div className="absolute -inset-8 border-2 border-brand-300/10 rounded-[4.5rem] animate-ping opacity-20"></div>
                  {animationPhase === 'INTENSE' && (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-full h-full border-t-4 border-brand-500 rounded-full animate-spin-slow opacity-60"></div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="text-center space-y-4">
            <h2 className={`text-4xl font-black text-white tracking-[0.4em] uppercase transition-all duration-300 ${animationPhase === 'INTENSE' ? 'scale-125 text-brand-400' : ''
              }`}>
              {animationPhase === 'SHAKE' ? 'Đang Tính Toán...' : 'ĐANG TIẾT LỘ...'}
            </h2>
            <div className="flex justify-center space-x-2">
              <div className="w-2 h-2 rounded-full bg-brand-500 animate-bounce"></div>
              <div className="w-2 h-2 rounded-full bg-brand-500 animate-bounce delay-100"></div>
              <div className="w-2 h-2 rounded-full bg-brand-500 animate-bounce delay-200"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 flex items-center justify-center relative overflow-hidden animate-fade-in">
      {showConfetti && <Snowfall />}
      <div className="max-w-4xl w-full bg-white rounded-[3rem] shadow-[0_50px_100px_-30px_rgba(0,0,0,0.2)] overflow-hidden border border-slate-100 relative animate-pop z-[60]">
        <div className={`w-full py-6 text-center text-white font-black tracking-[0.2em] text-2xl uppercase shadow-2xl relative overflow-hidden ${wonProduct?.rarity === Rarity.S ? 'bg-gradient-to-r from-yellow-400 via-amber-500 to-orange-600' :
          wonProduct?.rarity === Rarity.A ? 'bg-gradient-to-r from-purple-500 via-indigo-600 to-violet-700' :
            wonProduct?.rarity === Rarity.B ? 'bg-gradient-to-r from-blue-400 via-blue-500 to-blue-700' :
              'bg-slate-700'
          }`}>
          <div className="absolute inset-0 bg-white/20 animate-shimmer" style={{ backgroundSize: '1000px 100%' }}></div>
          <div className="relative flex items-center justify-center z-10">
            {wonProduct?.rarity === Rarity.S && <Star className="w-8 h-8 mr-4 fill-white animate-sparkle" />}
            {wonProduct?.rarity === Rarity.S ? "NHẬN ĐƯỢC HUYỀN THOẠI" :
              wonProduct?.rarity === Rarity.A ? "KHÁM PHÁ SỬ THI" :
                wonProduct?.rarity === Rarity.B ? "VẬT PHẨM HIẾM" : "VẬT PHẨM THƯỜNG"}
            {wonProduct?.rarity === Rarity.S && <Star className="w-8 h-8 ml-4 fill-white animate-sparkle" />}
          </div>
        </div>

        <div className="p-8 sm:p-16 text-center">
          <h2 className="text-4xl font-black text-slate-900 mb-2 uppercase tracking-tight">Đã Mở Khóa!</h2>
          <p className="text-slate-400 font-bold uppercase tracking-widest text-xs mb-10">Giao Dịch Kho #GH-{Math.floor(Math.random() * 100000)} Hoàn Tất</p>
          <div className="mb-12 relative inline-block group">
            <div className={`absolute -inset-10 rounded-full blur-[60px] opacity-40 group-hover:opacity-70 transition-opacity duration-1000 animate-pulse ${wonProduct?.rarity === Rarity.S ? 'bg-yellow-400' :
              wonProduct?.rarity === Rarity.A ? 'bg-purple-400' : 'bg-blue-400'
              }`} />
            <div className="relative h-80 w-80 sm:h-96 sm:w-96 mx-auto rounded-[3rem] p-3 bg-white shadow-2xl overflow-hidden border border-slate-50">
              <img src={wonProduct?.image} alt={wonProduct?.name} className="w-full h-full object-cover rounded-[2.5rem] transform group-hover:scale-110 transition duration-1000" />
            </div>
            {wonProduct?.rarity === Rarity.S && (
              <div className="absolute -top-10 -right-10 bg-gradient-to-br from-yellow-300 to-amber-500 text-white rounded-[2rem] p-5 shadow-2xl animate-bounce border-4 border-white">
                <Star className="w-10 h-10 fill-current" />
              </div>
            )}
          </div>
          <div className="mb-10">
            <p className="text-brand-600 font-black text-lg uppercase tracking-[0.2em] mb-2">{wonProduct?.brand}</p>
            <h3 className="text-4xl sm:text-5xl font-black text-slate-900 mb-6 tracking-tight leading-none">{wonProduct?.name}</h3>
            <div className="flex flex-wrap justify-center gap-3">
              <span className="bg-slate-100 text-slate-700 px-5 py-2 rounded-2xl text-xs font-black uppercase tracking-widest border border-slate-200">{wonProduct?.category}</span>
              <span className="bg-brand-50 text-brand-700 px-5 py-2 rounded-2xl text-xs font-black uppercase tracking-widest border border-brand-100">{wonProduct?.price?.toLocaleString() || '0'} Giá trị VNĐ</span>
            </div>
          </div>
          <div className="mb-12 bg-emerald-50 border border-emerald-100 rounded-3xl p-5 inline-flex items-center text-emerald-800 text-sm font-bold shadow-sm">
            <div className="bg-emerald-500 p-1.5 rounded-lg mr-4"><CheckCircle className="w-5 h-5 text-white" /></div>
            <div className="text-left">
              <p className="leading-tight uppercase text-[10px] font-black tracking-widest opacity-60">Trạng Thái Kho</p>
              <p>Đã chuyển đến Kho Ảo</p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row justify-center gap-6 max-w-2xl mx-auto">
            <button onClick={handleGoToWarehouse} className="flex-1 flex items-center justify-center px-8 py-5 border-2 border-slate-200 rounded-[1.5rem] text-slate-800 font-black uppercase tracking-widest hover:border-slate-300 hover:bg-slate-50 transition-all active:scale-95 shadow-sm">
              <Package className="w-6 h-6 mr-3" /> Kho Hàng
            </button>
            <button onClick={handleShipNow} className="flex-1 flex items-center justify-center px-8 py-5 bg-brand-600 rounded-[1.5rem] text-white font-black uppercase tracking-widest hover:bg-brand-700 transition-all shadow-[0_20px_40px_-10px_rgba(225,29,72,0.3)] active:scale-95">
              <Truck className="w-6 h-6 mr-3" /> Giao Ngay
            </button>
          </div>
          <button onClick={reset} className="mt-12 text-slate-400 hover:text-brand-600 text-sm font-black uppercase tracking-[0.3em] transition-colors">Quay Lại Trung Tâm Bí Ẩn</button>
        </div>
      </div>




    </div>
  );
};

const TrendingUp = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline>
    <polyline points="17 6 23 6 23 12"></polyline>
  </svg>
);