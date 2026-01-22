import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { ShoppingBag, ArrowLeft, Star, ShieldCheck, Droplet, Heart, Loader2, Check, Truck, RotateCcw, Shield } from 'lucide-react';

export const ProductDetail = () => {
  const { selectedProductId, products, addToCart, setView, wishlist, toggleWishlist, setSelectedProductId, navigateToProduct, reviews, addReview, currentUser, showToast } = useStore();
  const [isAdding, setIsAdding] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [ratingInput, setRatingInput] = useState(5);
  const [commentInput, setCommentInput] = useState('');

  const product = products.find(p => p.id === selectedProductId);
  const [activeImage, setActiveImage] = useState<string>('');



  React.useEffect(() => {
    if (product) {
      setActiveImage(product.image);
    }
  }, [product]);

  if (!product) return <div>Sản phẩm không tìm thấy</div>;

  const relatedProducts = products
    .filter(p => p.category === product.category && p.id !== product.id)
    .slice(0, 4);

  const productReviews = Array.isArray(reviews) ? reviews.filter(r => r.productId === selectedProductId) : [];
  const averageRating = productReviews.length > 0
    ? (productReviews.reduce((acc, r) => acc + (r?.rating || 0), 0) / productReviews.length)
    : (product?.rating || 0);

  const handleAddToCart = () => {
    if (!currentUser) {
      showToast('Vui lòng đăng nhập để thêm vào giỏ hàng', 'INFO');
      setView('LOGIN');
      return;
    }
    if (isAdding) return;
    setIsAdding(true);

    // Simulate network/processing delay
    setTimeout(() => {
      addToCart(product);
      setIsAdding(false);
      setJustAdded(true);

      // Reset "Just Added" state after 2 seconds
      setTimeout(() => setJustAdded(false), 2000);
    }, 800);
  };


  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
      <button
        onClick={() => setView('SHOP')}
        className="flex items-center text-slate-500 hover:text-brand-600 mb-6 transition-colors group"
      >
        <ArrowLeft className="w-4 h-4 mr-1 transition-transform group-hover:-translate-x-1" /> Quay Lại Cửa Hàng
      </button>

      <div className="lg:grid lg:grid-cols-2 lg:gap-x-12 lg:items-start">
        {/* Image Gallery */}
        <div className="flex flex-col-reverse animate-slide-up" style={{ animationDelay: '100ms' }}>
          {/* Thumbnails */}
          {product.images && product.images.length > 1 && (
            <div className="mt-4 w-full max-w-2xl mx-auto block lg:max-w-none">
              <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent snap-x" aria-label="Product image gallery">
                {product.images.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveImage(img)}
                    className={`relative rounded-md h-20 w-20 flex-shrink-0 snap-start flex items-center justify-center bg-white border-2 transition-all ${activeImage === img ? 'border-brand-600 ring-2 ring-brand-100' : 'border-transparent hover:border-brand-300'}`}
                  >
                    <img src={img} alt="" className="absolute inset-0 w-full h-full object-center object-cover rounded-md" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Main Image */}
          <div className="w-full aspect-[4/3] bg-gray-100 rounded-lg overflow-hidden relative group mt-4 lg:mt-0">
            <img
              src={activeImage || product.image}
              alt={product.name}
              className="w-full h-full object-center object-contain bg-white transition-transform duration-500"
            />
          </div>
        </div>

        {/* Product Info */}
        <div className="mt-10 px-4 sm:px-0 sm:mt-16 lg:mt-0 animate-slide-up" style={{ animationDelay: '200ms' }}>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">{product.name}</h1>
          <div className="mt-3">
            <h2 className="sr-only">Product information</h2>
            <p className="text-3xl text-brand-600 font-bold">{product.price.toLocaleString()} đ</p>
          </div>

          {/* Reviews */}
          <div className="mt-3">
            <div className="flex items-center">
              <div className="flex items-center text-yellow-400">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className={`w-5 h-5 ${i < Math.round(averageRating) ? 'fill-current' : 'text-gray-300'}`} />
                ))}
              </div>
              <p className="sr-only">{averageRating.toFixed(1)} out of 5 stars</p>
              <a href="#reviews" className="ml-3 text-sm font-medium text-brand-600 hover:text-brand-500">{productReviews.length} đánh giá</a>
            </div>
          </div>

          <div className="mt-6">
            <h3 className="sr-only">Description</h3>
            <p className="text-base text-slate-700 space-y-6">{product.description}</p>
          </div>

          {/* Skin Type Badge */}
          <div className="mt-6 flex flex-wrap gap-2">
            {product.skinType.map((type) => (
              <span key={type} className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-100">
                <Droplet className="w-3 h-3 mr-1" /> {type}
              </span>
            ))}
          </div>

          {/* Add to Cart */}
          <div className="mt-10 flex gap-4">
            <button
              onClick={() => toggleWishlist(product.id)}
              className={`p-3 rounded-md border flex items-center justify-center transition-all active:scale-95 ${wishlist.includes(product.id)
                ? 'border-red-200 bg-red-50 text-red-500'
                : 'border-slate-300 text-slate-400 hover:bg-slate-50 hover:border-slate-400'
                }`}
              title="Thêm vào Yêu Thích"
            >
              <Heart className={`w-6 h-6 ${wishlist.includes(product.id) ? 'fill-current' : ''}`} />
            </button>
            <button
              onClick={handleAddToCart}
              disabled={isAdding}
              className={`max-w-xs flex-1 border border-transparent rounded-md py-3 px-8 flex items-center justify-center text-base font-medium text-white focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-50 focus:ring-brand-500 sm:w-full transition-all shadow-lg shadow-brand-200 active:scale-95 ${justAdded ? 'bg-green-600 hover:bg-green-700' : 'bg-brand-600 hover:bg-brand-700'
                }`}
            >
              {isAdding ? (
                <span key="adding" className="flex items-center"><Loader2 className="w-5 h-5 animate-spin" /></span>
              ) : justAdded ? (
                <span key="added" className="flex items-center"><Check className="w-5 h-5 mr-2" /> Đã Thêm</span>
              ) : (
                <span key="normal" className="flex items-center"><ShoppingBag className="w-5 h-5 mr-2" /> Thêm vào giỏ</span>
              )}
            </button>
          </div>

          {/* Ingredients & Analysis */}
          <section className="mt-12 border-t pt-10">
            <div className="grid grid-cols-1 gap-4 mb-8">
              <div className="flex items-start p-4 bg-slate-50 rounded-xl border border-slate-100">
                <Shield className="w-5 h-5 text-brand-600 mt-0.5 mr-3 flex-shrink-0" />
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">Cam Kết Chính Hãng 100%</h4>
                  <p className="text-xs text-slate-500 mt-1">Hoàn tiền gấp đôi nếu phát hiện hàng giả. Chất lượng được đảm bảo.</p>
                </div>
              </div>

              <div className="flex items-start p-4 bg-slate-50 rounded-xl border border-slate-100">
                <Truck className="w-5 h-5 text-brand-600 mt-0.5 mr-3 flex-shrink-0" />
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">Vận Chuyển Nhanh Chóng</h4>
                  <p className="text-xs text-slate-500 mt-1">Miễn phí vận chuyển cho đơn từ 500k. Giao hàng toàn quốc 2-4 ngày.</p>
                </div>
              </div>

              <div className="flex items-start p-4 bg-slate-50 rounded-xl border border-slate-100">
                <RotateCcw className="w-5 h-5 text-brand-600 mt-0.5 mr-3 flex-shrink-0" />
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">Đổi Trả Dễ Dàng</h4>
                  <p className="text-xs text-slate-500 mt-1">Hỗ trợ đổi trả trong vòng 7 ngày nếu có lỗi từ nhà sản xuất.</p>
                </div>
              </div>
            </div>

            <div className="mt-6">
              <h4 className="font-medium text-slate-900">Thành Phần Chính:</h4>
              <ul className="list-disc pl-5 mt-2 space-y-1 text-sm text-slate-600">
                {product.ingredients.map((ing, idx) => (
                  <li key={idx}><span className="font-semibold">{ing.name}:</span> {ing.description}</li>
                ))}
              </ul>
            </div>
          </section>
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <div className="mt-16 border-t border-slate-200 pt-16 animate-slide-up">
          <h2 className="text-2xl font-bold text-slate-900 mb-8">Sản Phẩm Tương Tự</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {relatedProducts.map((relatedProduct) => (
              <div
                key={relatedProduct.id}
                className="group relative bg-white rounded-lg shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden cursor-pointer hover-lift"
                onClick={() => {
                  navigateToProduct(relatedProduct.id);
                }}
              >
                <div className="aspect-w-1 aspect-h-1 w-full overflow-hidden bg-gray-200 h-64 relative">
                  <img
                    src={relatedProduct.image}
                    alt={relatedProduct.name}
                    className="h-full w-full object-cover object-center group-hover:scale-110 transition-transform duration-700"
                  />
                  {relatedProduct.stock < 10 && (
                    <div className="absolute bottom-2 right-2 bg-red-500 text-white text-xs font-bold px-2 py-1 rounded shadow-sm animate-pulse">
                      Sắp Cháy Hàng
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <h3 className="text-lg font-medium text-slate-900 truncate group-hover:text-brand-600 transition-colors">
                    {relatedProduct.name}
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">{relatedProduct.brand}</p>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-brand-600 font-bold">{relatedProduct.price.toLocaleString()} đ</span>
                    <div className="flex items-center text-yellow-400 text-sm">
                      <Star className="w-4 h-4 fill-current" />
                      <span className="ml-1 text-slate-600">{relatedProduct.rating}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )
      }
      {/* Reviews Section */}
      <div id="reviews" className="mt-16 border-t border-slate-200 pt-10">
        <h3 className="text-2xl font-bold text-slate-900 mb-6">Đánh Giá Từ Khách Hàng</h3>

        <div className="grid md:grid-cols-3 gap-8">
          {/* Reviews List */}
          <div className="md:col-span-2 space-y-6">
            {productReviews.length > 0 ? (
              productReviews.map(review => (
                <div key={review.id} className="bg-slate-50 p-4 rounded-lg border border-slate-100">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex items-center">
                      <div className="w-8 h-8 rounded-full bg-brand-100 flex items-center justify-center text-brand-600 font-bold mr-3">
                        {review.userName.charAt(0)}
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-800 text-sm">{review.userName}</h4>
                        <div className="flex text-yellow-400 text-xs">
                          {[...Array(5)].map((_, i) => (
                            <Star key={i} className={`w-3 h-3 ${i < review.rating ? 'fill-current' : 'text-gray-300'}`} />
                          ))}
                        </div>
                      </div>
                    </div>
                    <span className="text-xs text-slate-400">{review.date}</span>
                  </div>
                  <p className="text-slate-600 text-sm">{review.comment}</p>
                </div>
              ))
            ) : (
              <p className="text-slate-500 italic">Chưa có đánh giá nào. Hãy là người đầu tiên!</p>
            )}
          </div>

          {/* Review Form */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm h-fit">
            <h4 className="font-bold text-slate-800 mb-4">Viết Đánh Giá</h4>
            {currentUser ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Đánh giá của bạn</label>
                  <div className="flex space-x-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        onClick={() => setRatingInput(star)}
                        className={`transition-transform hover:scale-110 ${star <= ratingInput ? 'text-yellow-400 fill-current' : 'text-gray-300'}`}
                      >
                        <Star className="w-6 h-6" />
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Nhận xét</label>
                  <textarea
                    rows={3}
                    className="w-full border-gray-300 rounded-lg p-2.5 border text-sm"
                    placeholder="Chia sẻ cảm nhận của bạn..."
                    value={commentInput}
                    onChange={(e) => setCommentInput(e.target.value)}
                  />
                </div>
                <button
                  onClick={() => {
                    if (commentInput.trim()) {
                      addReview(selectedProductId!, ratingInput, commentInput);
                      setCommentInput('');
                      setRatingInput(5);
                      // alert('Cảm ơn bạn đã đánh giá!');
                    }
                  }}
                  className="w-full bg-brand-600 hover:bg-brand-700 text-white py-2 rounded-lg text-sm font-bold transition-colors"
                >
                  Gửi Đánh Giá
                </button>
              </div>
            ) : (
              <div className="text-center py-4">
                <p className="text-slate-500 mb-3 text-sm">Vui lòng đăng nhập để đánh giá.</p>
                <button onClick={() => setView('LOGIN')} className="text-brand-600 font-bold hover:underline text-sm">Đăng Nhập Ngay</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div >
  );
};