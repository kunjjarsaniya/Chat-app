import { Calendar, Users, MapPin, Clock, Search, Bell, Plus, ChevronRight } from 'lucide-react';
import { motion } from 'framer-motion';

const mockEvents = [
  {
    id: 1,
    title: 'Product Sync & Review',
    circle: 'Engineering',
    date: 'OCT 28',
    time: '10:00 AM - 11:00 AM',
    location: 'Zoom Video',
    description: 'Weekly review of API v4 endpoints deployment and follow request flow verification.',
    attendees: 12
  },
  {
    id: 2,
    title: 'Design Ops Review',
    circle: 'Design Ops',
    date: 'NOV 02',
    time: '2:30 PM - 3:30 PM',
    location: 'Circle Hub',
    description: 'Critique on the responsive layout improvements and interactive user profile cards.',
    attendees: 6
  },
  {
    id: 3,
    title: 'Go-to-market Strategy Sync',
    circle: 'Launch Squad',
    date: 'NOV 12',
    time: '4:00 PM - 5:00 PM',
    location: 'Google Meet',
    description: 'Final alignment on launch assets, social media cards, and community beta test rollout.',
    attendees: 8
  }
];

const Events = () => {
  return (
    <div className="app-page">
      {/* Header */}
      <header className="app-header justify-between">
        <div className="flex items-center gap-3">
          <Calendar size={20} className="text-brand" />
          <h1 className="text-xl font-semibold tracking-tight text-text-primary">Events</h1>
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
          {/* Calendar Header Widget */}
          <section className="glass-panel overflow-hidden rounded-2xl p-5 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="section-kicker">Upcoming Syncs</p>
                <h2 className="mt-1 text-2xl font-semibold text-text-primary">Stay aligned with your collaborative circles.</h2>
                <p className="mt-2 text-xs text-text-secondary max-w-md">
                  Browse and join upcoming circle meetings, collaborative reviews, and community sync sessions.
                </p>
              </div>
              <button className="btn-primary w-auto py-2.5 px-4 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer shadow-md shadow-brand/10 hover:bg-brand-light active:scale-95 shrink-0 self-start sm:self-auto">
                <Plus size={14} />
                Create Event
              </button>
            </div>
          </section>

          {/* Events Listings */}
          <section className="space-y-4">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-sm font-semibold text-text-primary">Events Calendar</h2>
              <span className="text-xs text-text-tertiary bg-surface-muted/50 px-2 py-0.5 rounded-full">
                {mockEvents.length} events
              </span>
            </div>

            <div className="space-y-3">
              {mockEvents.map((event) => (
                <motion.div
                  key={event.id}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.15 }}
                  className="soft-card p-4 hover:border-brand/40 transition-all flex flex-col sm:flex-row gap-4 items-start bg-surface/85"
                >
                  {/* Date Badge */}
                  <div className="bg-brand-soft text-brand w-14 h-14 rounded-2xl flex flex-col items-center justify-center shrink-0 border border-brand/5">
                    <span className="text-[9px] font-extrabold uppercase leading-none mb-1">{event.date.split(' ')[0]}</span>
                    <span className="text-lg font-bold leading-none">{event.date.split(' ')[1]}</span>
                  </div>

                  {/* Event Info */}
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase bg-surface-muted text-brand border border-border/40">
                        {event.circle}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-text-primary">{event.title}</h3>
                    <p className="text-xs text-text-secondary leading-relaxed">{event.description}</p>
                    
                    <div className="flex flex-wrap gap-4 pt-1 text-[11px] text-text-tertiary font-medium">
                      <div className="flex items-center gap-1.5">
                        <Clock size={13} className="text-brand" />
                        <span>{event.time}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <MapPin size={13} className="text-brand" />
                        <span>{event.location}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Users size={13} className="text-brand" />
                        <span>{event.attendees} attending</span>
                      </div>
                    </div>
                  </div>

                  <button className="icon-btn h-9 w-9 border border-border/80 self-end sm:self-center cursor-pointer">
                    <ChevronRight size={16} />
                  </button>
                </motion.div>
              ))}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};

export default Events;
