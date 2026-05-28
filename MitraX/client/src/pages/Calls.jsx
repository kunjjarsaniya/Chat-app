import { Phone, Video, ArrowUpRight, ArrowDownLeft, PhoneOff, Trash2, Search, Bell, User } from 'lucide-react';
import { motion } from 'framer-motion';

const mockCalls = [
  {
    id: 1,
    name: 'Kunj Jarsaniya',
    username: 'kunj_jarsaniya',
    avatarUrl: null,
    type: 'video',
    status: 'incoming',
    time: 'Today, 2:30 PM',
    duration: '14 mins',
  },
  {
    id: 2,
    name: 'Sarah Lee',
    username: 'sarah_lee',
    avatarUrl: null,
    type: 'audio',
    status: 'outgoing',
    time: 'Yesterday, 6:15 PM',
    duration: '3 mins 45s',
  },
  {
    id: 3,
    name: 'Alex Rivera',
    username: 'alex_rivera',
    avatarUrl: null,
    type: 'video',
    status: 'missed',
    time: 'Oct 24, 11:20 AM',
    duration: null,
  },
  {
    id: 4,
    name: 'Marketing Circle',
    username: 'marketing_grp',
    avatarUrl: null,
    type: 'audio',
    status: 'incoming',
    time: 'Oct 22, 4:05 PM',
    duration: '45 mins',
  }
];

const Calls = () => {
  const getCallIcon = (type) => {
    return type === 'video' ? <Video size={16} /> : <Phone size={16} />;
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'incoming':
        return <ArrowDownLeft size={14} className="text-brand-accent" />;
      case 'outgoing':
        return <ArrowUpRight size={14} className="text-brand-accent" />;
      case 'missed':
        return <PhoneOff size={14} className="text-text-danger" />;
      default:
        return null;
    }
  };

  const getStatusText = (call) => {
    if (call.status === 'missed') return 'Missed';
    return `${call.status === 'incoming' ? 'Incoming' : 'Outgoing'} • ${call.duration}`;
  };

  return (
    <div className="app-page">
      {/* Header */}
      <header className="app-header justify-between">
        <div className="flex items-center gap-3">
          <Phone size={20} className="text-brand" />
          <h1 className="text-xl font-semibold tracking-tight text-text-primary">Calls</h1>
        </div>
        <div className="flex items-center gap-2.5">
          <button className="icon-btn h-9 w-9 cursor-pointer">
            <Search size={18} />
          </button>
          <button className="icon-btn h-9 w-9 cursor-pointer">
            <Bell size={18} />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        <div className="content-wrap max-w-3xl space-y-6">
          {/* Hero Banner Widget */}
          <section className="glass-panel overflow-hidden rounded-2xl p-5 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="section-kicker">Call Logs</p>
                <h2 className="mt-1 text-2xl font-semibold text-text-primary">Connect instantly with high-fidelity audio and video.</h2>
                <p className="mt-2 text-xs text-text-secondary max-w-md">
                  Keep track of your direct interactions and team syncs. Click any contact to start a new peer-to-peer WebRTC session.
                </p>
              </div>
              <div className="flex gap-3 text-sm">
                <div className="soft-card min-w-[110px] px-4 py-2.5 text-center bg-surface-muted/30">
                  <p className="text-[10px] uppercase font-bold text-text-tertiary">Total calls</p>
                  <p className="mt-1 text-lg font-semibold text-text-primary">34</p>
                </div>
                <div className="soft-card min-w-[110px] px-4 py-2.5 text-center bg-surface-muted/30">
                  <p className="text-[10px] uppercase font-bold text-text-tertiary">Missed</p>
                  <p className="mt-1 text-lg font-semibold text-text-danger">3</p>
                </div>
              </div>
            </div>
          </section>

          {/* Call History List */}
          <section className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-sm font-semibold text-text-primary">Recent Calls</h2>
              <button className="text-xs text-text-danger hover:underline font-medium inline-flex items-center gap-1.5 cursor-pointer">
                <Trash2 size={12} />
                Clear Logs
              </button>
            </div>

            <div className="soft-card p-2 sm:p-3 space-y-1 bg-surface/85">
              {mockCalls.map((call) => (
                <motion.div
                  key={call.id}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.15 }}
                  className="list-row flex items-center justify-between p-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl overflow-hidden border border-border shrink-0 bg-surface-muted flex items-center justify-center text-brand">
                      {call.avatarUrl ? (
                        <img src={call.avatarUrl} alt={call.name} className="w-full h-full object-cover" />
                      ) : (
                        <User size={18} />
                      )}
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs font-bold text-text-primary leading-none">{call.name}</h4>
                      <p className="text-[10px] text-text-tertiary mt-1">@{call.username}</p>
                      <div className="flex items-center gap-1 mt-1 text-[10px] text-text-secondary">
                        {getStatusIcon(call.status)}
                        <span>{getStatusText(call)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-text-tertiary mr-2 hidden sm:inline-block">{call.time}</span>
                    <button 
                      className={`h-9 w-9 rounded-xl flex items-center justify-center border border-border/80 text-text-secondary hover:text-brand hover:bg-brand-soft/20 cursor-pointer active:scale-95 transition-all`}
                      title={`Call ${call.name}`}
                    >
                      {getCallIcon(call.type)}
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};

export default Calls;
