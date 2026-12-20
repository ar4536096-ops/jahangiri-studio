// اتصال واقعی پیام‌رسان: MQTT روی WebSocket — بروکرهای عمومی رایگان با پشتیبان خودکار
import mqtt, { type MqttClient } from 'mqtt';

export type BusStatus = 'connecting' | 'online' | 'offline';

export interface PresenceInfo {
  on: boolean;
  uid: string;
  name: string;
  ts: number;
}

const PREFIX = 'jahan/studio/msg/v1';
const BROKERS = [
  'wss://broker.hivemq.com:8884/mqtt',
  'wss://test.mosquitto.org:8081/',
  'wss://broker.emqx.io:8084/mqtt',
];

type EventCb = (topic: string, data: Record<string, unknown>) => void;
type StatusCb = (status: BusStatus, broker: string) => void;

export class MessengerBus {
  private client: MqttClient | null = null;
  private brokerIdx = 0;
  private tries = 0;
  private everConnected = false;
  private room = '';
  private uid = '';
  private status: BusStatus = 'offline';
  private statusCbs = new Set<StatusCb>();
  private eventCbs = new Set<EventCb>();

  get brokerName(): string {
    return ['HiveMQ', 'Mosquitto', 'EMQX'][this.brokerIdx % BROKERS.length];
  }

  onStatus(cb: StatusCb): () => void {
    this.statusCbs.add(cb);
    cb(this.status, this.brokerName);
    return () => this.statusCbs.delete(cb);
  }

  onEvent(cb: EventCb): () => void {
    this.eventCbs.add(cb);
    return () => this.eventCbs.delete(cb);
  }

  private setStatus(s: BusStatus) {
    if (this.status === s) return;
    this.status = s;
    for (const cb of this.statusCbs) cb(s, this.brokerName);
  }

  private t = {
    msgWild: (r: string) => `${PREFIX}/r/${r}/m/+`,
    msg: (r: string, id: string) => `${PREFIX}/r/${r}/m/${id}`,
    evt: (r: string) => `${PREFIX}/r/${r}/evt`,
    readWild: (r: string) => `${PREFIX}/r/${r}/rd/+`,
    read: (r: string, uid: string) => `${PREFIX}/r/${r}/rd/${uid}`,
    onWild: (r: string) => `${PREFIX}/r/${r}/on/+`,
    on: (r: string, uid: string) => `${PREFIX}/r/${r}/on/${uid}`,
  };

  /** ورود به اتاق — اتصال با حضور زنده (LWT برای آفلاین خودکار) */
  join(room: string, uid: string, name: string): void {
    this.disconnect();
    this.room = room;
    this.uid = uid;
    this.tries = 0;
    this.everConnected = false;
    this.connect(name);
  }

  leave(): void {
    if (this.client && this.everConnected) {
      try {
        this.client.publish(this.t.on(this.room, this.uid), JSON.stringify({ on: false, uid: this.uid, ts: Date.now() }), {
          qos: 0,
          retain: true,
        });
      } catch {
        /* مهم نیست */
      }
    }
    this.disconnect();
    this.room = '';
    this.setStatus('offline');
  }

  private disconnect(): void {
    if (this.client) {
      const c = this.client;
      this.client = null;
      try {
        c.removeAllListeners();
        c.end(true);
      } catch {
        /* مهم نیست */
      }
    }
  }

  private connect(name: string): void {
    const room = this.room;
    const uid = this.uid;
    const url = BROKERS[this.brokerIdx % BROKERS.length];
    this.setStatus('connecting');
    const c = mqtt.connect(url, {
      connectTimeout: 7000,
      reconnectPeriod: 2500,
      resubscribe: true,
      will: {
        topic: this.t.on(room, uid),
        payload: JSON.stringify({ on: false, uid, ts: Date.now() }),
        qos: 0,
        retain: true,
      },
    });
    this.client = c;

    c.on('connect', () => {
      if (this.client !== c) return;
      this.everConnected = true;
      this.tries = 0;
      this.setStatus('online');
      c.subscribe(
        [this.t.msgWild(room), this.t.readWild(room), this.t.onWild(room), this.t.evt(room)],
        { qos: 1 },
        (err) => {
          if (err) console.warn('subscribe failed', err.message);
        },
      );
      // حضور زنده
      this.publishRaw(this.t.on(room, uid), { on: true, uid, name, ts: Date.now() }, true);
    });

    c.on('message', (topic: string, payload: Buffer) => {
      if (this.client !== c) return;
      let data: Record<string, unknown>;
      try {
        data = JSON.parse(payload.toString());
      } catch {
        return;
      }
      for (const cb of this.eventCbs) cb(topic, data);
    });

    c.on('error', (err: Error) => {
      if (this.client !== c) return;
      console.warn('mqtt error:', err.message);
      this.setStatus('offline');
      if (!this.everConnected) {
        this.tries += 1;
        if (this.tries >= 2) this.failover(name);
      }
    });

    c.on('close', () => {
      if (this.client !== c) return;
      if (!this.everConnected) {
        this.tries += 1;
        if (this.tries >= 2) this.failover(name);
      } else {
        this.setStatus('offline');
      }
    });
  }

  /** جابه‌جایی به بروکر بعدی وقتی بروکر فعلی جواب نمی‌دهد */
  private failover(name: string): void {
    this.brokerIdx = (this.brokerIdx + 1) % BROKERS.length;
    this.tries = 0;
    this.disconnect();
    if (this.room) this.connect(name);
  }

  private publishRaw(topic: string, data: unknown, retain: boolean, cb?: (ok: boolean) => void): void {
    const c = this.client;
    if (!c || !c.connected) {
      cb?.(false);
      return;
    }
    const payload = JSON.stringify(data);
    if (payload.length > 900_000) {
      cb?.(false);
      return;
    }
    c.publish(topic, payload, { qos: 1, retain }, (err) => cb?.(!err));
  }

  /** ارسال/به‌روزرسانی یک پیام (retained → تاریخچهٔ تازه‌واردها) */
  publishMsg(room: string, id: string, data: unknown, cb?: (ok: boolean) => void): void {
    this.publishRaw(this.t.msg(room, id), data, true, cb);
  }

  /** رویداد لحظه‌ای (تایپ و…) */
  publishEvt(room: string, data: unknown): void {
    this.publishRaw(this.t.evt(room), data, false);
  }

  /** مarker خوانده شدن (retained per-user) */
  publishRead(room: string, uid: string, ts: number): void {
    this.publishRaw(this.t.read(room, uid), { uid, ts, at: Date.now() }, true);
  }
}

/** رشتهٔ کوتاه برای نمایش وضعیت اتصال */
export function statusLabel(s: BusStatus): string {
  return s === 'online' ? 'متصل' : s === 'connecting' ? 'در حال اتصال…' : 'قطع — در حال تلاش';
}
