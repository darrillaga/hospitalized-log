# API Design

## Overview

RESTful API design for Hospital Care Coordination App. All endpoints require authentication via NextAuth.js session.

## Base URL

```
Development: http://localhost:3000/api
Production: https://your-app.vercel.app/api
```

## Authentication

All API routes (except webhooks) require a valid session cookie from NextAuth.js.

**Headers**:

```
Cookie: next-auth.session-token=<token>
```

**Authorization**: Middleware checks if user is whitelisted before allowing access.

## Common Response Formats

### Success Response

```json
{
  "success": true,
  "data": { ... }
}
```

### Error Response

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message"
  }
}
```

### Pagination

```json
{
  "success": true,
  "data": [...],
  "pagination": {
    "page": 1,
    "pageSize": 20,
    "total": 150,
    "totalPages": 8
  }
}
```

## API Endpoints

---

### Authentication

#### POST `/api/auth/[...nextauth]`

NextAuth.js handles all auth routes. See NextAuth.js documentation.

---

### Patient

#### GET `/api/patient`

Get current patient information.

**Response**:

```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "name": "María González",
    "roomNumber": "302",
    "floor": "3",
    "admissionDate": "2024-01-20T10:00:00Z",
    "hospital": "Hospital General",
    "emergencyContacts": [
      {
        "name": "Juan González",
        "phone": "+34612345678",
        "relationship": "Hijo"
      }
    ],
    "daysHospitalized": 6,
    "createdAt": "2024-01-20T10:00:00Z",
    "updatedAt": "2024-01-26T14:30:00Z"
  }
}
```

#### POST `/api/patient`

Create patient profile (if doesn't exist).

**Request Body**:

```json
{
  "name": "María González",
  "roomNumber": "302",
  "floor": "3",
  "admissionDate": "2024-01-20T10:00:00Z",
  "hospital": "Hospital General",
  "emergencyContacts": [
    {
      "name": "Juan González",
      "phone": "+34612345678",
      "relationship": "Hijo"
    }
  ]
}
```

**Response**: Same as GET `/api/patient`

#### PUT `/api/patient`

Update patient information.

**Request Body**: Same as POST

**Response**: Same as GET `/api/patient`

---

### Notes

#### GET `/api/notes`

List all notes with pagination.

**Query Parameters**:

- `page` (number, default: 1)
- `pageSize` (number, default: 20, max: 100)
- `type` (string, optional: "TEXT" | "VOICE")

**Response**:

```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "content": "Paciente descansó bien durante la noche",
      "type": "TEXT",
      "audioUrl": null,
      "author": {
        "id": "uuid",
        "name": "Juan González",
        "email": "juan@example.com"
      },
      "createdAt": "2024-01-26T08:30:00Z",
      "updatedAt": "2024-01-26T08:30:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "pageSize": 20,
    "total": 45,
    "totalPages": 3
  }
}
```

#### POST `/api/notes`

Create a new note.

**Request Body**:

```json
{
  "content": "Paciente descansó bien durante la noche",
  "type": "TEXT"
}
```

**Response**:

```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "content": "Paciente descansó bien durante la noche",
    "type": "TEXT",
    "audioUrl": null,
    "author": {
      "id": "uuid",
      "name": "Juan González"
    },
    "createdAt": "2024-01-26T08:30:00Z",
    "updatedAt": "2024-01-26T08:30:00Z"
  }
}
```

#### PUT `/api/notes/[id]`

Update a note.

**Request Body**:

```json
{
  "content": "Paciente descansó muy bien durante la noche"
}
```

**Response**: Same as POST

#### DELETE `/api/notes/[id]`

Delete a note.

**Response**:

```json
{
  "success": true,
  "data": {
    "id": "uuid"
  }
}
```

---

### Medical Rounds

#### GET `/api/rounds`

List medical rounds.

**Query Parameters**:

- `page` (number, default: 1)
- `pageSize` (number, default: 20)
- `type` (string, optional: "past" | "scheduled")

**Response**:

```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "doctorName": "Dr. García",
      "specialty": "Cardiología",
      "notes": "Paciente estable, continuar con tratamiento",
      "scheduledAt": null,
      "completedAt": "2024-01-26T10:00:00Z",
      "createdBy": {
        "id": "uuid",
        "name": "Juan González"
      },
      "createdAt": "2024-01-26T10:30:00Z",
      "updatedAt": "2024-01-26T10:30:00Z"
    }
  ],
  "pagination": { ... }
}
```

#### POST `/api/rounds`

Create a medical round record.

**Request Body**:

```json
{
  "doctorName": "Dr. García",
  "specialty": "Cardiología",
  "notes": "Paciente estable, continuar con tratamiento",
  "scheduledAt": null, // null for past rounds
  "completedAt": "2024-01-26T10:00:00Z" // null for scheduled rounds
}
```

**Response**: Same structure as GET item

#### PUT `/api/rounds/[id]`

Update a medical round.

**Request Body**: Same as POST

**Response**: Same structure as GET item

#### DELETE `/api/rounds/[id]`

Delete a medical round.

**Response**:

```json
{
  "success": true,
  "data": { "id": "uuid" }
}
```

---

### Medications

#### GET `/api/medications`

List medications.

**Query Parameters**:

- `active` (boolean, optional: filter active medications)

**Response**:

```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "name": "Paracetamol",
      "dosage": "500mg",
      "frequency": "Cada 8 horas",
      "startDate": "2024-01-20T00:00:00Z",
      "endDate": null,
      "administrationLog": [
        {
          "id": "uuid",
          "administeredBy": {
            "id": "uuid",
            "name": "Juan González"
          },
          "administeredAt": "2024-01-26T08:00:00Z",
          "notes": null
        }
      ],
      "createdAt": "2024-01-20T10:00:00Z",
      "updatedAt": "2024-01-26T08:00:00Z"
    }
  ]
}
```

#### POST `/api/medications`

Add a new medication.

**Request Body**:

```json
{
  "name": "Paracetamol",
  "dosage": "500mg",
  "frequency": "Cada 8 horas",
  "startDate": "2024-01-20T00:00:00Z",
  "endDate": null
}
```

**Response**: Same structure as GET item

#### PUT `/api/medications/[id]`

Update medication.

**Request Body**: Same as POST

**Response**: Same structure as GET item

#### DELETE `/api/medications/[id]`

Delete medication.

**Response**:

```json
{
  "success": true,
  "data": { "id": "uuid" }
}
```

#### POST `/api/medications/[id]/log`

Log medication administration.

**Request Body**:

```json
{
  "administeredAt": "2024-01-26T08:00:00Z",
  "notes": "Paciente toleró bien"
}
```

**Response**:

```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "medicationId": "uuid",
    "administeredBy": {
      "id": "uuid",
      "name": "Juan González"
    },
    "administeredAt": "2024-01-26T08:00:00Z",
    "notes": "Paciente toleró bien"
  }
}
```

#### GET `/api/medications/[id]/logs`

Get medication administration history.

**Query Parameters**:

- `page` (number, default: 1)
- `pageSize` (number, default: 50)

**Response**: Paginated list of logs

---

### Vital Signs

#### GET `/api/vitals`

List vital signs.

**Query Parameters**:

- `page` (number, default: 1)
- `pageSize` (number, default: 50)
- `type` (string, optional: filter by type)

**Response**:

```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "type": "BLOOD_PRESSURE",
      "value": "120/80",
      "unit": "mmHg",
      "recordedBy": {
        "id": "uuid",
        "name": "Juan González"
      },
      "recordedAt": "2024-01-26T09:00:00Z",
      "notes": null
    }
  ],
  "pagination": { ... }
}
```

#### POST `/api/vitals`

Record a vital sign.

**Request Body**:

```json
{
  "type": "BLOOD_PRESSURE",
  "value": "120/80",
  "unit": "mmHg",
  "recordedAt": "2024-01-26T09:00:00Z",
  "notes": null
}
```

**Response**: Same structure as GET item

#### DELETE `/api/vitals/[id]`

Delete a vital sign record.

**Response**:

```json
{
  "success": true,
  "data": { "id": "uuid" }
}
```

---

### Visitors

#### GET `/api/visitors`

List visitors.

**Query Parameters**:

- `page` (number, default: 1)
- `pageSize` (number, default: 50)

**Response**:

```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "name": "Ana García",
      "relationship": "Hermana",
      "visitedAt": "2024-01-26T15:00:00Z",
      "leftAt": "2024-01-26T17:00:00Z",
      "notes": "Trajo flores",
      "loggedBy": {
        "id": "uuid",
        "name": "Juan González"
      }
    }
  ],
  "pagination": { ... }
}
```

#### POST `/api/visitors`

Log a visitor.

**Request Body**:

```json
{
  "name": "Ana García",
  "relationship": "Hermana",
  "visitedAt": "2024-01-26T15:00:00Z",
  "leftAt": "2024-01-26T17:00:00Z",
  "notes": "Trajo flores"
}
```

**Response**: Same structure as GET item

#### PUT `/api/visitors/[id]`

Update visitor log.

**Request Body**: Same as POST

**Response**: Same structure as GET item

#### DELETE `/api/visitors/[id]`

Delete visitor log.

**Response**:

```json
{
  "success": true,
  "data": { "id": "uuid" }
}
```

---

### Questions for Doctors

#### GET `/api/questions`

List questions.

**Query Parameters**:

- `page` (number, default: 1)
- `pageSize` (number, default: 50)
- `status` (string, optional: "PENDING" | "ASKED" | "ANSWERED")

**Response**:

```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "content": "¿Cuándo podremos ajustar la medicación?",
      "category": "Medicación",
      "priority": "MEDIUM",
      "status": "PENDING",
      "answer": null,
      "answeredBy": null,
      "answeredAt": null,
      "extractedByAI": false,
      "sourceNote": null,
      "createdBy": {
        "id": "uuid",
        "name": "Juan González"
      },
      "createdAt": "2024-01-26T10:00:00Z",
      "updatedAt": "2024-01-26T10:00:00Z"
    }
  ],
  "pagination": { ... }
}
```

#### POST `/api/questions`

Add a question.

**Request Body**:

```json
{
  "content": "¿Cuándo podremos ajustar la medicación?",
  "category": "Medicación",
  "priority": "MEDIUM"
}
```

**Response**: Same structure as GET item

#### PUT `/api/questions/[id]`

Update a question (e.g., mark as asked, add answer).

**Request Body**:

```json
{
  "status": "ANSWERED",
  "answer": "Se ajustará en la próxima ronda médica"
}
```

**Response**: Same structure as GET item

#### DELETE `/api/questions/[id]`

Delete a question.

**Response**:

```json
{
  "success": true,
  "data": { "id": "uuid" }
}
```

#### POST `/api/questions/auto-extract` 🔒 Premium

Auto-extract questions from recent notes using AI.

**Request Body**:

```json
{
  "lookbackHours": 48
}
```

**Response**:

```json
{
  "success": true,
  "data": {
    "suggestedQuestions": [
      {
        "content": "¿Deberíamos preguntar sobre el dolor de cabeza mencionado?",
        "priority": "HIGH",
        "sourceNote": {
          "id": "uuid",
          "content": "Paciente mencionó dolor de cabeza leve",
          "createdAt": "2024-01-25T20:00:00Z"
        },
        "confidence": 0.85
      }
    ]
  }
}
```

**Error (if not premium)**:

```json
{
  "success": false,
  "error": {
    "code": "PREMIUM_REQUIRED",
    "message": "Esta función requiere una cuenta premium"
  }
}
```

---

### Timeline

#### GET `/api/timeline`

Get unified timeline of all events.

**Query Parameters**:

- `page` (number, default: 1)
- `pageSize` (number, default: 50)
- `type` (string, optional: filter by event type)
- `startDate` (ISO string, optional)
- `endDate` (ISO string, optional)

**Response**:

```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "type": "NOTE",
      "timestamp": "2024-01-26T14:30:00Z",
      "data": {
        "content": "Paciente descansó bien",
        "author": { "name": "Juan González" }
      }
    },
    {
      "id": "uuid",
      "type": "MEDICAL_ROUND",
      "timestamp": "2024-01-26T10:00:00Z",
      "data": {
        "doctorName": "Dr. García",
        "notes": "Paciente estable"
      }
    },
    {
      "id": "uuid",
      "type": "VITAL_SIGN",
      "timestamp": "2024-01-26T09:00:00Z",
      "data": {
        "type": "BLOOD_PRESSURE",
        "value": "120/80"
      }
    }
  ],
  "pagination": { ... }
}
```

---

### AI Chat 🔒 Premium

#### POST `/api/chat`

Ask a question to AI assistant.

**Request Body**:

```json
{
  "message": "¿Cómo ha evolucionado la presión arterial?"
}
```

**Response**:

```json
{
  "success": true,
  "data": {
    "answer": "La presión arterial ha mostrado mejoría. Hace 3 días estaba en 140/90 y hoy se registró 120/80.",
    "sources": [
      {
        "type": "VITAL_SIGN",
        "id": "uuid",
        "timestamp": "2024-01-26T09:00:00Z",
        "excerpt": "120/80 mmHg"
      },
      {
        "type": "VITAL_SIGN",
        "id": "uuid",
        "timestamp": "2024-01-23T09:00:00Z",
        "excerpt": "140/90 mmHg"
      }
    ],
    "confidence": 0.95
  }
}
```

**Error (insufficient data)**:

```json
{
  "success": true,
  "data": {
    "answer": "No tengo suficiente información para responder esa pregunta.",
    "sources": [],
    "confidence": 0.0
  }
}
```

---

### Daily Recap 🔒 Premium

#### POST `/api/recap/generate`

Generate daily recap.

**Request Body**:

```json
{
  "date": "2024-01-26"
}
```

**Response**:

```json
{
  "success": true,
  "data": {
    "date": "2024-01-26",
    "summary": {
      "notes": {
        "count": 5,
        "highlights": [
          "Paciente descansó bien durante la noche",
          "Buena tolerancia a la medicación"
        ]
      },
      "medicalRounds": {
        "count": 1,
        "details": [
          {
            "doctorName": "Dr. García",
            "specialty": "Cardiología",
            "summary": "Paciente estable, continuar tratamiento"
          }
        ]
      },
      "medications": {
        "administered": 3,
        "list": ["Paracetamol", "Omeprazol"]
      },
      "vitals": {
        "count": 4,
        "changes": ["Presión arterial: mejoría (140/90 → 120/80)"]
      },
      "visitors": {
        "count": 2,
        "names": ["Ana García", "Pedro Martínez"]
      },
      "scheduledRounds": [
        {
          "doctorName": "Dr. López",
          "specialty": "Neurología",
          "scheduledAt": "2024-01-27T10:00:00Z"
        }
      ]
    },
    "generatedAt": "2024-01-26T23:00:00Z",
    "generatedBy": "AI"
  }
}
```

#### GET `/api/recap/[date]`

Get cached recap for a specific date.

**Response**: Same as POST `/api/recap/generate`

---

### WhatsApp Integration

#### GET `/api/webhooks/whatsapp`

Webhook verification endpoint (called by Meta).

**Query Parameters**:

- `hub.mode` (string): "subscribe"
- `hub.verify_token` (string): verification token
- `hub.challenge` (string): challenge string to echo

**Response**: Echo the challenge string

#### POST `/api/webhooks/whatsapp`

Receive WhatsApp messages.

**Request Body** (from Meta):

```json
{
  "entry": [
    {
      "changes": [
        {
          "value": {
            "messages": [
              {
                "from": "34612345678",
                "id": "wamid.xxx",
                "text": {
                  "body": "Paciente comió bien al mediodía"
                },
                "timestamp": "1706274000"
              }
            ]
          }
        }
      ]
    }
  ]
}
```

**Response**:

```json
{
  "success": true
}
```

**Side Effect**: Creates a Note record from the message body.

#### POST `/api/notifications/send` 🔒 Premium

Send WhatsApp notification.

**Request Body**:

```json
{
  "recipients": ["34612345678"],
  "message": "Ronda médica programada: Dr. García a las 15:00"
}
```

**Response**:

```json
{
  "success": true,
  "data": {
    "sent": 1,
    "failed": 0,
    "messageIds": ["wamid.xxx"]
  }
}
```

---

### Feature Flags & Admin

#### GET `/api/feature-flags`

Get current feature flags for user.

**Response**:

```json
{
  "success": true,
  "data": {
    "isPremium": false,
    "premiumUntil": null,
    "features": {
      "aiAutoExtract": false,
      "aiChat": false,
      "aiRecap": false,
      "whatsappNotifications": false,
      "multiPatient": false,
      "unlimitedMembers": false
    },
    "limits": {
      "maxMembers": 10,
      "maxPatients": 1,
      "dataRetentionDays": 90
    }
  }
}
```

#### PUT `/api/admin/feature-flags` (Admin only)

Update feature flags for a patient.

**Request Body**:

```json
{
  "patientId": "uuid",
  "isPremium": true,
  "premiumUntil": "2024-12-31T23:59:59Z"
}
```

**Response**: Same as GET `/api/feature-flags`

---

## Error Codes

| Code                  | HTTP Status | Description                      |
| --------------------- | ----------- | -------------------------------- |
| `UNAUTHORIZED`        | 401         | Not authenticated                |
| `FORBIDDEN`           | 403         | Not authorized (not whitelisted) |
| `NOT_FOUND`           | 404         | Resource not found               |
| `VALIDATION_ERROR`    | 400         | Invalid request data             |
| `PREMIUM_REQUIRED`    | 402         | Feature requires premium         |
| `RATE_LIMIT_EXCEEDED` | 429         | Too many requests                |
| `INTERNAL_ERROR`      | 500         | Server error                     |

## Rate Limiting

- Standard endpoints: 100 requests/minute per user
- AI endpoints: 10 requests/minute per user
- WhatsApp webhook: No rate limit (verified by signature)

## Webhooks Security

WhatsApp webhook endpoint verifies requests using:

1. Verify token (for webhook setup)
2. Signature verification (for incoming messages)

## Data Retention

Free tier: Data older than 90 days is automatically archived.
Premium: Unlimited data retention.

Archived data is not accessible via API but stored for potential restoration.
