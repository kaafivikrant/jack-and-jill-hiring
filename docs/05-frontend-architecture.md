# Jack & Jill - Frontend Architecture

## 1. Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript (strict mode)
- **Styling**: Tailwind CSS
- **Components**: shadcn/ui + custom components
- **State**:
  - Server state: TanStack Query (React Query)
  - Client state: Zustand
  - Form state: React Hook Form + Zod
- **Analytics**:
  - PostHog (product analytics)
  - HubSpot (CRM)
  - Meta Pixel (ads)
  - Albacross (B2B intent)

## 2. Project Structure

```
jack-and-jill-web/
├── app/                          # Next.js App Router
│   ├── (auth)/                   # Auth route group
│   │   ├── login/
│   │   ├── register/
│   │   └── oauth-callback/
│   ├── (dashboard)/              # Dashboard route group
│   │   ├── candidate/
│   │   │   ├── page.tsx          # Candidate dashboard
│   │   │   ├── profile/
│   │   │   ├── matches/
│   │   │   └── conversations/
│   │   ├── employer/
│   │   │   ├── page.tsx          # Employer dashboard
│   │   │   ├── jobs/
│   │   │   ├── matches/
│   │   │   ├── team/
│   │   │   └── settings/
│   │   └── admin/
│   ├── api/                      # API routes (if needed)
│   ├── docs/                     # Developer docs
│   ├── llms.txt                  # Machine-readable context
│   ├── llms-full.txt
│   ├── layout.tsx                # Root layout with providers
│   └── page.tsx                  # Marketing landing page
├── components/
│   ├── ui/                       # shadcn/ui components
│   ├── auth/
│   ├── chat/
│   │   ├── ChatWindow.tsx
│   │   ├── MessageBubble.tsx
│   │   ├── VoiceCall.tsx         # WebRTC voice component
│   │   └── SuggestedResponses.tsx
│   ├── jobs/
│   │   ├── JobCard.tsx
│   │   ├── JobForm.tsx
│   │   ├── JobPipeline.tsx       # Kanban board
│   │   └── MatchCard.tsx
│   ├── profile/
│   │   ├── ProfileForm.tsx
│   │   ├── ResumeUploader.tsx
│   │   ├── SkillsInput.tsx
│   │   └── EvidenceDisplay.tsx
│   └── layout/
│       ├── Navbar.tsx
│       ├── Sidebar.tsx
│       └── Footer.tsx
├── hooks/
│   ├── useAuth.ts
│   ├── useConversation.ts
│   ├── useMatches.ts
│   └── useRealtime.ts            # WebSocket/Realtime
├── lib/
│   ├── api.ts                    # API client (axios/fetch wrapper)
│   ├── auth.ts                   # Auth utilities
│   ├── websocket.ts              # WebSocket client
│   ├── analytics.ts              # Analytics wrapper
│   └── utils.ts
├── stores/
│   ├── authStore.ts              # Zustand auth store
│   ├── chatStore.ts
│   └── uiStore.ts
├── types/
│   ├── api.ts
│   ├── models.ts
│   └── enums.ts
└── public/
    └── assets/
```

## 3. Key Components

### Chat Interface (Jack/Jill)

```tsx
// components/chat/ChatWindow.tsx
'use client';

import { useState, useRef, useEffect } from 'react';
import { useConversation } from '@/hooks/useConversation';
import { MessageBubble } from './MessageBubble';
import { SuggestedResponses } from './SuggestedResponses';
import { VoiceCall } from './VoiceCall';

interface ChatWindowProps {
  agent: 'jack' | 'jill';
  userId: string;
}

export function ChatWindow({ agent, userId }: ChatWindowProps) {
  const [input, setInput] = useState('');
  const [isVoiceMode, setIsVoiceMode] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const {
    messages,
    conversationState,
    sendMessage,
    isLoading,
    error
  } = useConversation({ agent, userId });

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim()) return;
    await sendMessage(input);
    setInput('');
  };

  return (
    <div className="flex flex-col h-full bg-white rounded-lg border">
      {/* Header */}
      <div className="p-4 border-b flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${
            agent === 'jack' ? 'bg-blue-500' : 'bg-purple-500'
          }`} />
          <h3 className="font-semibold capitalize">{agent}</h3>
          <span className="text-xs text-gray-500">({conversationState})</span>
        </div>
        <button
          onClick={() => setIsVoiceMode(!isVoiceMode)}
          className="p-2 rounded-full hover:bg-gray-100"
        >
          {isVoiceMode ? 'Text' : 'Voice'}
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => (
          <MessageBubble key={msg.id} message={msg} />
        ))}
        {isLoading && (
          <div className="flex gap-2 text-gray-400">
            <div className="animate-bounce">.</div>
            <div className="animate-bounce delay-100">.</div>
            <div className="animate-bounce delay-200">.</div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Voice Mode */}
      {isVoiceMode && (
        <VoiceCall
          agent={agent}
          conversationId={messages[0]?.conversationId}
        />
      )}

      {/* Input */}
      {!isVoiceMode && (
        <div className="p-4 border-t">
          {/* Suggested responses */}
          {messages[messages.length - 1]?.suggestedResponses && (
            <SuggestedResponses
              responses={messages[messages.length - 1].suggestedResponses}
              onSelect={setInput}
            />
          )}

          <div className="flex gap-2 mt-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder={`Message ${agent}...`}
              className="flex-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={isLoading}
            />
            <button
              onClick={handleSend}
              disabled={isLoading}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              Send
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
```

### Voice Call Component (WebRTC)

```tsx
// components/chat/VoiceCall.tsx
'use client';

import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';

interface VoiceCallProps {
  agent: 'jack' | 'jill';
  conversationId: string;
}

export function VoiceCall({ agent, conversationId }: VoiceCallProps) {
  const [isConnected, setIsConnected] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const localAudioRef = useRef<HTMLAudioElement>(null);
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);

  useEffect(() => {
    const initVoice = async () => {
      // CRITICAL: Must include auth token in request
      const token = localStorage.getItem('accessToken');

      const pc = new RTCPeerConnection({
        iceServers: [{ urls: 'stun:stun.jackandjill.ai:3478' }]
      });
      peerConnectionRef.current = pc;

      // Get local audio
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach(track => pc.addTrack(track, stream));

      // Create offer
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      // Send to server WITH AUTH
      const response = await api.post(
        `/v1/conversations/${conversationId}/voice/connect`,
        { sdpOffer: offer.sdp },
        { headers: { Authorization: `Bearer ${token}` } }  // VULNERABILITY FIX
      );

      // Set remote description
      await pc.setRemoteDescription(new RTCSessionDescription({
        type: 'answer',
        sdp: response.data.sdpAnswer
      }));

      // Handle ICE candidates
      response.data.iceServers?.forEach((server: any) => {
        pc.addIceCandidate(new RTCIceCandidate(server));
      });

      // Handle remote stream
      pc.ontrack = (event) => {
        if (localAudioRef.current) {
          localAudioRef.current.srcObject = event.streams[0];
        }
      };

      // Detect agent speaking (simplified)
      pc.onconnectionstatechange = () => {
        setIsConnected(pc.connectionState === 'connected');
      };

      // Audio level detection for "speaking" indicator
      const audioContext = new AudioContext();
      const analyser = audioContext.createAnalyser();
      const source = audioContext.createMediaStreamSource(stream);
      source.connect(analyser);

      const detectSpeaking = () => {
        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(dataArray);
        const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
        setIsSpeaking(average > 20);
        requestAnimationFrame(detectSpeaking);
      };
      detectSpeaking();
    };

    initVoice();

    return () => {
      peerConnectionRef.current?.close();
    };
  }, [conversationId]);

  return (
    <div className="p-8 flex flex-col items-center justify-center bg-gray-50">
      <div className={`w-24 h-24 rounded-full flex items-center justify-center ${
        isConnected ? 'bg-green-100' : 'bg-gray-200'
      }`}>
        <div className={`w-16 h-16 rounded-full ${
          isSpeaking ? 'animate-pulse bg-green-500' : 'bg-blue-500'
        }`} />
      </div>
      <p className="mt-4 text-sm text-gray-600">
        {isConnected ? `Connected to ${agent}` : 'Connecting...'}
      </p>
      <audio ref={localAudioRef} autoPlay />
    </div>
  );
}
```

### Job Pipeline (Kanban Board)

```tsx
// components/jobs/JobPipeline.tsx
'use client';

import { useState } from 'react';
import { DndContext, useDraggable, useDroppable } from '@dnd-kit/core';
import { MatchCard } from './MatchCard';
import { MatchStatus } from '@/types/enums';

const stages: { id: MatchStatus; label: string }[] = [
  { id: 'suggested', label: 'Suggested' },
  { id: 'contacted', label: 'Contacted' },
  { id: 'screening', label: 'Screening' },
  { id: 'interview', label: 'Interview' },
  { id: 'offer', label: 'Offer' },
  { id: 'hired', label: 'Hired' },
  { id: 'rejected', label: 'Rejected' }
];

export function JobPipeline({ jobId }: { jobId: string }) {
  const { matches, updateMatchStatus } = useMatches(jobId);

  const handleDragEnd = (event: any) => {
    const { active, over } = event;
    if (!over) return;

    const matchId = active.id;
    const newStatus = over.id as MatchStatus;

    updateMatchStatus(matchId, newStatus);
  };

  return (
    <DndContext onDragEnd={handleDragEnd}>
      <div className="flex gap-4 overflow-x-auto pb-4">
        {stages.map((stage) => (
          <PipelineColumn
            key={stage.id}
            stage={stage}
            matches={matches.filter(m => m.status === stage.id)}
          />
        ))}
      </div>
    </DndContext>
  );
}

function PipelineColumn({ stage, matches }: {
  stage: { id: string; label: string };
  matches: any[];
}) {
  const { setNodeRef } = useDroppable({ id: stage.id });

  return (
    <div
      ref={setNodeRef}
      className="flex-shrink-0 w-80 bg-gray-50 rounded-lg p-4"
    >
      <h4 className="font-semibold mb-3 flex items-center justify-between">
        {stage.label}
        <span className="bg-gray-200 text-gray-600 text-xs px-2 py-1 rounded-full">
          {matches.length}
        </span>
      </h4>
      <div className="space-y-3">
        {matches.map((match) => (
          <DraggableMatchCard key={match.id} match={match} />
        ))}
      </div>
    </div>
  );
}

function DraggableMatchCard({ match }: { match: any }) {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({
    id: match.id
  });

  const style = transform ? {
    transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`
  } : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
    >
      <MatchCard match={match} />
    </div>
  );
}
```

## 4. Analytics Integration

```typescript
// lib/analytics.ts
import posthog from 'posthog-js';

export const analytics = {
  init() {
    posthog.init(process.env.NEXT_PUBLIC_POSTHOG_KEY!, {
      api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST,
      loaded: (posthog) => {
        if (process.env.NODE_ENV === 'development') posthog.debug();
      }
    });
  },

  identify(userId: string, traits: Record<string, any>) {
    posthog.identify(userId, traits);
  },

  track(event: string, properties?: Record<string, any>) {
    posthog.capture(event, properties);
  },

  // Key events
  trackResumeUpload(candidateId: string, fileType: string) {
    this.track('resume_uploaded', { candidateId, fileType });
  },

  trackMatchView(matchId: string, score: number) {
    this.track('match_viewed', { matchId, score });
  },

  trackConversationStart(agent: string, channel: string) {
    this.track('conversation_started', { agent, channel });
  },

  trackNegotiationRound(matchId: string, round: number) {
    this.track('negotiation_round', { matchId, round });
  }
};
```

## 5. Real-time Updates (WebSocket)

```typescript
// lib/websocket.ts
import { io, Socket } from 'socket.io-client';

class WebSocketClient {
  private socket: Socket | null = null;

  connect(token: string) {
    this.socket = io(process.env.NEXT_PUBLIC_WS_URL!, {
      auth: { token },
      transports: ['websocket']
    });

    this.socket.on('connect', () => {
      console.log('WS connected');
    });

    this.socket.on('disconnect', () => {
      console.log('WS disconnected');
    });
  }

  subscribeToMatch(matchId: string, callback: (data: any) => void) {
    this.socket?.emit('subscribe:match', { matchId });
    this.socket?.on(`match:${matchId}:updated`, callback);
  }

  subscribeToJob(jobId: string, callback: (data: any) => void) {
    this.socket?.emit('subscribe:job', { jobId });
    this.socket?.on(`job:${jobId}:updated`, callback);
  }

  disconnect() {
    this.socket?.disconnect();
  }
}

export const wsClient = new WebSocketClient();
```
