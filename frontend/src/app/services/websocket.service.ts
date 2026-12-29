import { Injectable } from '@angular/core';
import { Client, IMessage } from '@stomp/stompjs';
import { Observable, Subject } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class WebSocketService {
  private client: Client;

  constructor() {
    this.client = new Client({
      brokerURL: 'ws://localhost:8080/ws/websocket',
      webSocketFactory: () => {
        // SockJS fallback
        const SockJS = (window as any).SockJS;
        return SockJS ? new SockJS('http://localhost:8080/ws') : new WebSocket('ws://localhost:8080/ws/websocket');
      },
      reconnectDelay: 3000,
    });
    this.client.activate();
  }

  subscribeToChat(sectionId: string): Observable<any> {
    const subject = new Subject<any>();
    this.client.subscribe(`/topic/chat/${sectionId}`, (msg: IMessage) => {
      subject.next(JSON.parse(msg.body));
    });
    return subject.asObservable();
  }

  subscribeToTransaction(sectionId: string): Observable<any> {
    const subject = new Subject<any>();
    this.client.subscribe(`/topic/transaction/${sectionId}`, (msg: IMessage) => {
      subject.next(JSON.parse(msg.body));
    });
    return subject.asObservable();
  }

  disconnect() {
    this.client.deactivate();
  }
}