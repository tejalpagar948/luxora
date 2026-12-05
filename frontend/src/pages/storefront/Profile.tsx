import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { Container } from '../../components/layout/Container';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../context/AuthContext';
import { getUserOrders } from '../../../services/orderService';
import { useWishlist } from '../../hooks/useWishlist';
import { useCurrency } from '../../hooks/useCurrency';
import { useCancelOrder } from '../../hooks/useCancelOrder';
import { CancelOrderModal } from '../../components/order/CancelOrderModal';


export const Profile: React.FC = () => {
  const { user, loading, logout } = useAuth();
  const { formatPrice } = useCurrency();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'orders' | 'wishlist'>('orders');
  const { wishlist, removeFromWishlist } = useWishlist();
  const [orders, setOrders] = useState<any[]>([]);
  const [ordersLoading, setOrdersLoading] = useState<boolean>(false);
  const { cancelOrder, loading: cancelLoading } = useCancelOrder();
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [orderToCancel, setOrderToCancel] = useState<string | null>(null);

  const handleCancelOrderConfirm = async (reason: string) => {
    if (!orderToCancel) return;
    const success = await cancelOrder(orderToCancel, reason);
    if (success) {
      setOrders(prevOrders =>
        prevOrders.map(o =>
          o._id === orderToCancel
            ? {
                ...o,
                status: 'Cancelled',
                cancellation: { reason: reason || 'order cancelled by user', cancelledAt: new Date().toISOString() }
              }
            : o
        )
      );
      setIsCancelModalOpen(false);
      setOrderToCancel(null);
    }
  };

  const fetchOrders = async () => {
    setOrdersLoading(true);
    try {
      const res = await getUserOrders();
      if (res.data?.success) {
        setOrders(res.data.data || []);
      }
    } catch (err) {
      console.error("Error fetching orders:", err);
    } finally {
      setOrdersLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      toast.success('Logged out successfully');
      navigate('/login');
    } catch (error: any) {
      console.error(error);
      toast.error(
        error.response?.data?.message || 'Something went wrong'
      );
    }
  };

  useEffect(() => {
    if (user) {
      fetchOrders();
    }
  }, [user]);

  if (loading) {
    return (
      <div className="w-full min-h-screen flex items-center justify-center bg-background">
        <p className="font-body text-neutral-400">Loading profile...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="w-full min-h-screen py-[64px] bg-background">
        <Container>
          <div className="text-center py-[120px] border border-border-light rounded-lg bg-background-alt max-w-lg mx-auto">
            <span className="text-[48px] mb-4 block">👤</span>
            <h2 className="font-display text-headline-sm text-primary mb-2">
              Unauthorized
            </h2>
            <p className="text-neutral-500 mb-8">Please login to access your profile.</p>
            <a href="/login">
              <Button variant="primary">Go to Login</Button>
            </a>
          </div>
        </Container>
      </div>
    );
  }

  return (
    <div className="w-full bg-background min-h-screen py-[64px] font-body">
      <Container>
        <div className="max-w-4xl mx-auto">
          {/* Header section */}
          <div className="flex flex-col md:flex-row items-center gap-8 pb-8 border-b border-border-light mb-12">
            <div className="w-24 h-24 rounded-full overflow-hidden bg-neutral-100 border border-accent flex-shrink-0 flex items-center justify-center text-3xl text-neutral-500">
              {user.picture ? (
                <img src={user.picture} alt={user.fullName} className="w-full h-full object-cover" />
              ) : (
                <span>{user.fullName.charAt(0).toUpperCase()}</span>
              )}
            </div>
            <div className="text-center md:text-left flex-grow">
              <h1 className="font-display text-headline-md text-primary font-semibold mb-1">
                {user.fullName}
              </h1>
              <p className="text-sm text-neutral-400 mb-2">@{user.username}</p>
              <div className="flex flex-wrap justify-center md:justify-start gap-3">
                <span className="text-[10px] uppercase tracking-widest bg-background-alt text-accent font-semibold px-3 py-1 rounded-full border border-border-light">
                  {user.isAdmin ? 'Administrator' : 'Valued Customer'}
                </span>
              </div>
            </div>
            {/* Logout button */}
            <div className="flex-shrink-0 mt-4 md:mt-0">
              <Button
                variant="outline"
                className="border-red-200 hover:bg-red-50 hover:text-red-600 text-red-500 hover:border-red-600 !py-2.5 !px-5 text-xs font-semibold"
                onClick={handleLogout}
              >
                Log Out
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-12">
            {/* Left section: Personal Info card */}
            <div className={`${user.isAdmin ? 'md:col-span-12 max-w-2xl mx-auto w-full' : 'md:col-span-5'} bg-background-alt border border-border-light rounded-lg p-6 self-start`}>
              <h2 className="font-display text-headline-xs text-primary mb-6 font-semibold">
                Personal Information
              </h2>
              <div className="space-y-4">
                <div>
                  <span className="text-[10px] uppercase tracking-widest text-neutral-400 block mb-1">
                    Email Address
                  </span>
                  <span className="text-sm text-primary font-medium">{user.email}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase tracking-widest text-neutral-400 block mb-1">
                    Mobile Number
                  </span>
                  <span className="text-sm text-primary font-medium">
                    {user.mobile || 'Not provided'}
                  </span>
                </div>
              </div>
            </div>

            {/* Right section: Tabs for Order History and Wishlist */}
            {!user.isAdmin && (
              <div className="md:col-span-7">
                <div className="flex border-b border-border-light mb-6">
                  <button
                    onClick={() => setActiveTab('orders')}
                    className={`pb-4 px-4 font-display text-[18px] font-semibold border-b-2 transition-colors duration-200 cursor-pointer ${activeTab === 'orders'
                      ? 'border-accent text-accent'
                      : 'border-transparent text-neutral-400 hover:text-primary'
                      }`}
                  >
                    Order History ({orders.length})
                  </button>
                  <button
                    onClick={() => setActiveTab('wishlist')}
                    className={`pb-4 px-4 font-display text-[18px] font-semibold border-b-2 transition-colors duration-200 cursor-pointer ${activeTab === 'wishlist'
                      ? 'border-accent text-accent'
                      : 'border-transparent text-neutral-400 hover:text-primary'
                      }`}
                  >
                    My Wishlist ({wishlist.length})
                  </button>
                </div>

                {activeTab === 'orders' ? (
                  ordersLoading ? (
                    <div className="py-12 text-center animate-fadeIn">
                      <p className="text-sm text-neutral-400">Loading orders...</p>
                    </div>
                  ) : orders && orders.length > 0 ? (
                    <div className="space-y-4 animate-fadeIn">
                      {orders.map((order: any, idx: number) => (
                        <Link
                          key={order._id || idx}
                          to={`/profile/orders/${order._id}`}
                          className="block"
                        >
                          <div className="border border-border-light rounded-xl p-5 bg-background-alt flex justify-between items-center hover:shadow-md hover:border-accent/30 transition-all duration-300 cursor-pointer">
                            <div>
                              <p className="text-sm font-semibold text-primary font-display">Order #{order._id ? order._id.slice(-6).toUpperCase() : idx + 1}</p>
                              <p className="text-xs text-neutral-400 mt-0.5">{new Date(order.createdAt).toLocaleDateString()}</p>
                              <div className="flex flex-wrap items-center gap-3 mt-2">
                                <span className={`inline-block border text-[9px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider ${order.status === 'Pending'
                                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                                  : order.status === 'Cancelled'
                                    ? 'bg-red-50 text-red-700 border-red-200'
                                    : order.status === 'Shipped'
                                      ? 'bg-blue-50 text-blue-700 border-blue-200'
                                      : order.status === 'Delivered'
                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                        : 'bg-green-50 text-green-700 border-green-200'
                                  }`}>
                                  {order.status || 'Paid & Processing'}
                                </span>

                                {order.status === 'Pending' && (
                                  <button
                                    onClick={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      setOrderToCancel(order._id);
                                      setIsCancelModalOpen(true);
                                    }}
                                    className="text-[9px] font-bold uppercase tracking-wider text-red-700 hover:text-red-800 transition-colors duration-150 cursor-pointer border border-red-200 hover:border-red-300 rounded-full px-2.5 py-0.5 bg-red-50"
                                  >
                                    Cancel Order
                                  </button>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="text-base font-bold text-accent">{formatPrice(order.totalAmount)}</span>
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <div className="py-16 text-center border border-dashed border-border-light rounded-xl bg-background-alt flex flex-col items-center justify-center p-6 animate-fadeIn">
                      <div className="w-12 h-12 rounded-full bg-neutral-100 flex items-center justify-center mb-4 text-xl shadow-inner">📦</div>
                      <h3 className="font-display text-base font-semibold text-primary mb-1">No Orders Yet</h3>
                      <p className="text-xs text-neutral-400 max-w-xs mb-6">Looks like you haven't placed any orders yet. Explore our latest luxury collections.</p>
                      <Link to="/collections">
                        <Button variant="outline" className="!py-2 !px-4 text-xs font-semibold uppercase tracking-wider">Start Shopping</Button>
                      </Link>
                    </div>
                  )
                ) : (
                  wishlist.length > 0 ? (
                    <div className="space-y-4 animate-fadeIn">
                      {wishlist.map((product: any) => (
                        <div key={product._id} className="border border-border-light rounded-xl p-4 bg-background-alt flex items-center gap-4 hover:shadow-md transition-all duration-300">
                          <div className="w-16 h-16 rounded-lg overflow-hidden bg-neutral-50 flex-shrink-0">
                            <img src={product.image || 'https://via.placeholder.com/150'} alt={product.title} className="w-full h-full object-cover" />
                          </div>
                          <div className="flex-grow min-w-0">
                            <Link to={`/collections/${product._id}`} className="text-sm font-semibold text-primary hover:text-accent truncate block font-display">
                              {product.title}
                            </Link>
                            <p className="text-[10px] text-neutral-400 capitalize font-medium">{product.category}</p>
                            <p className="text-sm font-semibold text-accent mt-0.5">{formatPrice(product.price)}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Link to={`/collections/${product._id}`}>
                              <Button variant="outline" className="!py-1.5 !px-2.5 text-[9px] uppercase tracking-wider font-semibold font-body rounded-md">View</Button>
                            </Link>
                            <Button
                              variant="outline"
                              className="!py-1.5 !px-2.5 text-[9px] uppercase tracking-wider font-semibold font-body rounded-md border-red-200 hover:bg-red-50 hover:text-red-600 text-red-500 hover:border-red-600"
                              onClick={() => removeFromWishlist(product._id)}
                            >
                              Remove
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="py-16 text-center border border-dashed border-border-light rounded-xl bg-background-alt flex flex-col items-center justify-center p-6 animate-fadeIn">
                      <div className="w-12 h-12 rounded-full bg-neutral-100 flex items-center justify-center mb-4 text-xl shadow-inner text-red-400">❤️</div>
                      <h3 className="font-display text-base font-semibold text-primary mb-1">Your Wishlist is Empty</h3>
                      <p className="text-xs text-neutral-400 max-w-xs mb-6">Keep track of the products you love. Add items to your wishlist to see them here.</p>
                      <Link to="/collections">
                        <Button variant="outline" className="!py-2 !px-4 text-xs font-semibold uppercase tracking-wider">Browse Products</Button>
                      </Link>
                    </div>
                  )
                )}
              </div>
            )}
          </div>
        </div>
      </Container>

      <CancelOrderModal
        isOpen={isCancelModalOpen}
        onClose={() => {
          setIsCancelModalOpen(false);
          setOrderToCancel(null);
        }}
        onConfirm={handleCancelOrderConfirm}
        isLoading={cancelLoading}
      />
    </div>
  );
};
