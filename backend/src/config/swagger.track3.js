const paginationParams = [
  { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
  { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 } },
  { name: 'sort', in: 'query', schema: { type: 'string', example: '-createdAt' } },
];

export const track3Paths = {
  '/quran-progress': {
    post: {
      tags: ['Quran Progress'],
      summary: 'Log verified daily Quran memorization/revision (TEACHER only)',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['studentId', 'surah', 'startAyah', 'endAyah', 'type', 'score', 'tajweedScore'],
              properties: {
                studentId: { type: 'string' },
                sessionId: { type: 'string', nullable: true },
                surah: { type: 'integer', minimum: 1, maximum: 114, example: 67 },
                startAyah: { type: 'integer', minimum: 1, example: 1 },
                endAyah: { type: 'integer', minimum: 1, example: 15 },
                type: { type: 'string', enum: ['NEW_MEMORIZATION', 'REVISION'] },
                score: { type: 'number', minimum: 1, maximum: 10, example: 8.5 },
                tajweedScore: { type: 'number', minimum: 1, maximum: 10, example: 8.0 },
                mistakeCount: { type: 'integer', minimum: 0, default: 0 },
                notes: { type: 'string' },
              },
            },
          },
        },
      },
      responses: {
        201: { description: 'Quran progress logged with source=TEACHER, verificationStatus=VERIFIED' },
        400: { description: 'QURAN_INVALID_AYAH_RANGE or validation error' },
        403: { description: 'Forbidden (TEACHER only / student outside assigned groups)' },
      },
    },
  },
  '/students/{studentId}/quran-progress': {
    get: {
      tags: ['Quran Progress'],
      summary: 'List student Quran progress history (RBAC-scoped & filterable)',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'studentId', in: 'path', required: true, schema: { type: 'string' } },
        ...paginationParams,
        { name: 'surah', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 114 } },
        { name: 'type', in: 'query', schema: { type: 'string', enum: ['NEW_MEMORIZATION', 'REVISION'] } },
        { name: 'fromDate', in: 'query', schema: { type: 'string', format: 'date-time' } },
        { name: 'toDate', in: 'query', schema: { type: 'string', format: 'date-time' } },
      ],
      responses: {
        200: { description: 'Paginated Quran progress records retrieved' },
        403: { description: 'Forbidden' },
      },
    },
  },
  '/students/{studentId}/weakness-analytics': {
    get: {
      tags: ['Quran Progress'],
      summary: 'Per-Surah weakness & priority analytics sorted descending by weakness score',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'studentId', in: 'path', required: true, schema: { type: 'string' } }],
      responses: {
        200: { description: 'Per-Surah weakness analytics retrieved' },
        403: { description: 'Forbidden' },
      },
    },
  },
  '/revision-plans/generate': {
    post: {
      tags: ['Smart Revision Engine (RPI)'],
      summary: 'Generate a DRAFT RevisionPlan using the RPI algorithm (TEACHER, branch MANAGER)',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['studentId'],
              properties: {
                studentId: { type: 'string' },
                maxItems: { type: 'integer', minimum: 1, maximum: 30, default: 5 },
              },
            },
          },
        },
      },
      responses: {
        201: { description: 'Draft revision plan generated' },
        403: { description: 'Forbidden' },
      },
    },
  },
  '/students/{studentId}/revision-plans': {
    get: {
      tags: ['Smart Revision Engine (RPI)'],
      summary: 'List revision plans for a student (DRAFT plans hidden from STUDENT & PARENT)',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'studentId', in: 'path', required: true, schema: { type: 'string' } },
        ...paginationParams,
        {
          name: 'status',
          in: 'query',
          schema: { type: 'string', enum: ['DRAFT', 'APPROVED', 'ACTIVE', 'COMPLETED', 'CANCELLED'] },
        },
      ],
      responses: {
        200: { description: 'Paginated revision plans retrieved' },
      },
    },
  },
  '/revision-plans/{id}': {
    patch: {
      tags: ['Smart Revision Engine (RPI)'],
      summary: 'Edit items on a DRAFT revision plan (TEACHER only)',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['items'],
              properties: {
                items: {
                  type: 'array',
                  items: {
                    type: 'object',
                    required: ['surah', 'startAyah', 'endAyah'],
                    properties: {
                      surah: { type: 'integer', minimum: 1, maximum: 114 },
                      startAyah: { type: 'integer', minimum: 1 },
                      endAyah: { type: 'integer', minimum: 1 },
                      priorityIndex: { type: 'number', minimum: 0 },
                      isCompleted: { type: 'boolean' },
                    },
                  },
                },
              },
            },
          },
        },
      },
      responses: {
        200: { description: 'Draft revision plan updated' },
        400: { description: 'Plan is not DRAFT, immutable, or invalid ayah range' },
      },
    },
  },
  '/revision-plans/{id}/status': {
    patch: {
      tags: ['Smart Revision Engine (RPI)'],
      summary: 'Transition revision plan status (DRAFT->APPROVED->ACTIVE->COMPLETED/CANCELLED)',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['status'],
              properties: {
                status: { type: 'string', enum: ['APPROVED', 'ACTIVE', 'COMPLETED', 'CANCELLED'] },
              },
            },
          },
        },
      },
      responses: {
        200: { description: 'Plan status transitioned' },
        400: { description: 'Invalid transition or REVISION_PLAN_IMMUTABLE' },
      },
    },
  },
  '/revision-plans/{id}/items/{itemId}/toggle': {
    patch: {
      tags: ['Smart Revision Engine (RPI)'],
      summary: 'Toggle completion of an item on an ACTIVE plan (auto-completes plan when all finish)',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        { name: 'itemId', in: 'path', required: true, schema: { type: 'string' } },
      ],
      responses: {
        200: { description: 'Revision item toggled' },
        400: { description: 'Plan is not ACTIVE or immutable' },
      },
    },
  },
  '/evaluations': {
    post: {
      tags: ['Evaluations'],
      summary: 'Record student evaluation with auto-populated attendancePercentage',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['studentId', 'groupId', 'type', 'overallScore'],
              properties: {
                studentId: { type: 'string' },
                groupId: { type: 'string' },
                teacherId: { type: 'string' },
                type: { type: 'string', enum: ['REGULAR', 'FINAL'] },
                overallScore: { type: 'number', minimum: 1, maximum: 10 },
                comments: { type: 'string' },
              },
            },
          },
        },
      },
      responses: {
        201: { description: 'Evaluation recorded successfully' },
        403: { description: 'Forbidden' },
      },
    },
  },
  '/students/{studentId}/evaluations': {
    get: {
      tags: ['Evaluations'],
      summary: 'List evaluations for a student (strict 5-role RBAC)',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'studentId', in: 'path', required: true, schema: { type: 'string' } },
        ...paginationParams,
        { name: 'groupId', in: 'query', schema: { type: 'string' } },
        { name: 'type', in: 'query', schema: { type: 'string', enum: ['REGULAR', 'FINAL'] } },
      ],
      responses: {
        200: { description: 'Paginated evaluations retrieved' },
      },
    },
  },
  '/notifications': {
    get: {
      tags: ['Notifications'],
      summary: 'Retrieve authenticated user paginated notification inbox + unreadCount',
      security: [{ bearerAuth: [] }],
      parameters: [
        ...paginationParams,
        { name: 'unreadOnly', in: 'query', schema: { type: 'string', enum: ['true', 'false'] } },
      ],
      responses: {
        200: { description: 'Notifications retrieved' },
      },
    },
  },
  '/notifications/read-all': {
    patch: {
      tags: ['Notifications'],
      summary: 'Mark all authenticated user notifications as read',
      security: [{ bearerAuth: [] }],
      responses: {
        200: { description: 'All notifications marked as read' },
      },
    },
  },
  '/notifications/{id}/read': {
    patch: {
      tags: ['Notifications'],
      summary: 'Mark a single notification as read (owner only)',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      responses: {
        200: { description: 'Notification marked as read' },
        403: { description: 'Not the owner of this notification' },
      },
    },
  },
  '/notifications/broadcast': {
    post: {
      tags: ['Notifications'],
      summary: 'Broadcast notification (ADMIN global/branch; MANAGER strictly own branch)',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['title', 'message'],
              properties: {
                title: { type: 'string' },
                message: { type: 'string' },
                branchId: { type: 'string' },
                roles: {
                  type: 'array',
                  items: { type: 'string', enum: ['ADMIN', 'MANAGER', 'TEACHER', 'STUDENT', 'PARENT'] },
                },
                deliveryChannels: {
                  type: 'array',
                  items: { type: 'string', enum: ['IN_APP', 'PUSH'] },
                },
              },
            },
          },
        },
      },
      responses: {
        201: { description: 'Broadcast sent successfully' },
        403: { description: 'Cross-branch or RBAC forbidden' },
      },
    },
  },
};

export default track3Paths;
