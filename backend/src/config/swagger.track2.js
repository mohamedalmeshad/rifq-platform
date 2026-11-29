const paginationParams = [
  { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
  { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 } },
  { name: 'sort', in: 'query', schema: { type: 'string', example: '-createdAt' } },
];

export const track2Paths = {
  '/groups': {
    post: {
      tags: ['Groups'],
      summary: 'Create multi-track group with teacher schedule conflict validation (ADMIN, branch MANAGER)',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['name'],
              properties: {
                name: { type: 'string', example: 'Halaqat Al-Noor' },
                branchId: { type: 'string' },
                teacherId: { type: 'string', nullable: true },
                trackType: {
                  type: 'string',
                  enum: ['QURAN_MEMORIZATION', 'TAJWEED_ONLY', 'GENERAL_STUDIES'],
                },
                subject: { type: 'string' },
                curriculumDescription: { type: 'string' },
                level: { type: 'string' },
                schedule: {
                  type: 'array',
                  items: {
                    type: 'object',
                    required: ['day', 'time'],
                    properties: {
                      day: { type: 'string', example: 'Saturday' },
                      time: { type: 'string', example: '16:00' },
                    },
                  },
                },
              },
            },
          },
        },
      },
      responses: {
        201: { description: 'Group created and synced with teacher' },
        403: { description: 'Cross-branch or RBAC violation' },
        409: { description: 'Duplicate group name or teacher schedule conflict' },
      },
    },
    get: {
      tags: ['Groups'],
      summary: 'List groups (role-scoped, paginated, filterable by trackType & status)',
      security: [{ bearerAuth: [] }],
      parameters: [
        ...paginationParams,
        {
          name: 'trackType',
          in: 'query',
          schema: { type: 'string', enum: ['QURAN_MEMORIZATION', 'TAJWEED_ONLY', 'GENERAL_STUDIES'] },
        },
        { name: 'status', in: 'query', schema: { type: 'string', enum: ['ACTIVE', 'INACTIVE'] } },
        { name: 'search', in: 'query', schema: { type: 'string' } },
      ],
      responses: {
        200: { description: 'Paginated groups retrieved' },
      },
    },
  },
  '/groups/{id}': {
    get: {
      tags: ['Groups'],
      summary: 'Get group details by ID (role & branch scoped)',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      responses: {
        200: { description: 'Group retrieved' },
        403: { description: 'Forbidden' },
        404: { description: 'Group not found' },
      },
    },
    patch: {
      tags: ['Groups'],
      summary: 'Update group metadata, teacher, or schedule (re-checks schedule conflicts)',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      responses: {
        200: { description: 'Group updated successfully' },
        409: { description: 'Teacher schedule conflict or duplicate name' },
      },
    },
  },
  '/groups/{id}/students': {
    post: {
      tags: ['Groups'],
      summary: 'Enroll a same-branch student in group (syncs primaryGroupId or secondaryGroupIds)',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['studentId'],
              properties: { studentId: { type: 'string' } },
            },
          },
        },
      },
      responses: {
        200: { description: 'Student enrolled in group' },
        403: { description: 'Cross-branch violation' },
      },
    },
  },
  '/groups/{id}/students/{studentId}': {
    delete: {
      tags: ['Groups'],
      summary: 'Remove a student from group and update student group links',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        { name: 'studentId', in: 'path', required: true, schema: { type: 'string' } },
      ],
      responses: {
        200: { description: 'Student removed from group' },
      },
    },
  },
  '/sessions': {
    post: {
      tags: ['Sessions'],
      summary: 'Create a group session (TEACHER for assigned groups, branch MANAGER)',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['groupId', 'date', 'type'],
              properties: {
                groupId: { type: 'string' },
                teacherId: { type: 'string' },
                date: { type: 'string', format: 'date-time' },
                type: {
                  type: 'string',
                  enum: ['MEMORIZATION', 'REVISION', 'EVALUATION', 'LESSON', 'ONLINE'],
                },
                onlineClassId: { type: 'string', nullable: true },
                notes: { type: 'string' },
              },
            },
          },
        },
      },
      responses: {
        201: { description: 'Session created successfully' },
        403: { description: 'Forbidden' },
      },
    },
    get: {
      tags: ['Sessions'],
      summary: 'List sessions (filterable by groupId, type, fromDate, toDate)',
      security: [{ bearerAuth: [] }],
      parameters: [
        ...paginationParams,
        { name: 'groupId', in: 'query', schema: { type: 'string' } },
        {
          name: 'type',
          in: 'query',
          schema: {
            type: 'string',
            enum: ['MEMORIZATION', 'REVISION', 'EVALUATION', 'LESSON', 'ONLINE'],
          },
        },
        { name: 'fromDate', in: 'query', schema: { type: 'string', format: 'date-time' } },
        { name: 'toDate', in: 'query', schema: { type: 'string', format: 'date-time' } },
      ],
      responses: {
        200: { description: 'Paginated sessions retrieved' },
      },
    },
  },
  '/sessions/{id}': {
    get: {
      tags: ['Sessions'],
      summary: 'Get session details by ID',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      responses: { 200: { description: 'Session retrieved' } },
    },
    patch: {
      tags: ['Sessions'],
      summary: 'Update session metadata',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      responses: { 200: { description: 'Session updated' } },
    },
  },
  '/sessions/{sessionId}/attendance': {
    post: {
      tags: ['Attendance'],
      summary: 'Bulk upsert session attendance via bulkWrite on (sessionId, studentId)',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'sessionId', in: 'path', required: true, schema: { type: 'string' } }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['records'],
              properties: {
                records: {
                  type: 'array',
                  items: {
                    type: 'object',
                    required: ['studentId', 'status'],
                    properties: {
                      studentId: { type: 'string' },
                      status: { type: 'string', enum: ['PRESENT', 'ABSENT', 'LATE', 'EXCUSED'] },
                      notes: { type: 'string' },
                    },
                  },
                },
              },
            },
          },
        },
      },
      responses: {
        201: { description: 'Attendance recorded' },
        400: { description: 'Student not enrolled in session group' },
      },
    },
    get: {
      tags: ['Attendance'],
      summary: 'Retrieve session attendance sheet',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'sessionId', in: 'path', required: true, schema: { type: 'string' } }],
      responses: { 200: { description: 'Session attendance sheet retrieved' } },
    },
  },
  '/students/{studentId}/attendance-summary': {
    get: {
      tags: ['Attendance'],
      summary: 'Get student attendance counts & percentage ((PRESENT + EXCUSED) / totalSessions * 100)',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'studentId', in: 'path', required: true, schema: { type: 'string' } },
        { name: 'groupId', in: 'query', schema: { type: 'string' } },
      ],
      responses: {
        200: { description: 'Attendance summary retrieved' },
        403: { description: 'Forbidden (unlinked parent or unauthorized scope)' },
      },
    },
  },
  '/online-classes': {
    post: {
      tags: ['Online Classes'],
      summary: 'Schedule HTTPS online class and optionally create/link an ONLINE session',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['groupId', 'title', 'meetingUrl', 'scheduledAt'],
              properties: {
                groupId: { type: 'string' },
                title: { type: 'string' },
                meetingUrl: { type: 'string', format: 'uri', example: 'https://meet.google.com/abc-defg-hij' },
                scheduledAt: { type: 'string', format: 'date-time' },
                createSession: { type: 'boolean', default: false },
                sessionId: { type: 'string' },
              },
            },
          },
        },
      },
      responses: {
        201: { description: 'Online class scheduled' },
        400: { description: 'Invalid non-HTTPS meetingUrl' },
      },
    },
    get: {
      tags: ['Online Classes'],
      summary: 'List online classes (role/branch/group scoped; supports upcoming=true)',
      security: [{ bearerAuth: [] }],
      parameters: [
        ...paginationParams,
        { name: 'groupId', in: 'query', schema: { type: 'string' } },
        { name: 'upcoming', in: 'query', schema: { type: 'string', enum: ['true', 'false'] } },
      ],
      responses: { 200: { description: 'Paginated online classes retrieved' } },
    },
  },
  '/online-classes/{id}': {
    patch: {
      tags: ['Online Classes'],
      summary: 'Update online class (creator TEACHER or branch MANAGER)',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      responses: { 200: { description: 'Online class updated' } },
    },
    delete: {
      tags: ['Online Classes'],
      summary: 'Delete online class (creator TEACHER or branch MANAGER)',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      responses: { 200: { description: 'Online class deleted' } },
    },
  },
  '/assignments': {
    post: {
      tags: ['Assignments'],
      summary: 'Create dual-targeted assignment (groupId OR studentId required)',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['title', 'assignmentType', 'dueDate'],
              properties: {
                groupId: { type: 'string', nullable: true },
                studentId: { type: 'string', nullable: true },
                title: { type: 'string' },
                instructions: { type: 'string' },
                assignmentType: {
                  type: 'string',
                  enum: ['RECITING', 'QUIZ', 'WRITTEN_TASK', 'READING'],
                },
                targetSurah: { type: 'integer', minimum: 1, maximum: 114, nullable: true },
                maxScore: { type: 'number', default: 10 },
                dueDate: { type: 'string', format: 'date-time' },
              },
            },
          },
        },
      },
      responses: {
        201: { description: 'Assignment created' },
        400: { description: 'Neither groupId nor studentId provided' },
      },
    },
    get: {
      tags: ['Assignments'],
      summary: 'List role-scoped assignments',
      security: [{ bearerAuth: [] }],
      parameters: [
        ...paginationParams,
        { name: 'groupId', in: 'query', schema: { type: 'string' } },
        { name: 'studentId', in: 'query', schema: { type: 'string' } },
        {
          name: 'assignmentType',
          in: 'query',
          schema: { type: 'string', enum: ['RECITING', 'QUIZ', 'WRITTEN_TASK', 'READING'] },
        },
      ],
      responses: { 200: { description: 'Paginated assignments retrieved' } },
    },
  },
  '/assignments/{id}': {
    get: {
      tags: ['Assignments'],
      summary: 'Get assignment details by ID (role-scoped)',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      responses: { 200: { description: 'Assignment retrieved' } },
    },
  },
  '/assignments/{id}/submissions': {
    post: {
      tags: ['Assignments'],
      summary: 'Submit assignment (STUDENT only) with server-side isLate computation',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['submissionContent'],
              properties: {
                submissionContent: { type: 'string' },
              },
            },
          },
        },
      },
      responses: {
        201: { description: 'Assignment submitted (with server-computed isLate)' },
        403: { description: 'Student not eligible' },
        409: { description: 'Duplicate submission' },
      },
    },
    get: {
      tags: ['Assignments'],
      summary: 'List submissions for an assignment (TEACHER, branch MANAGER)',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        ...paginationParams,
      ],
      responses: { 200: { description: 'Paginated submissions retrieved' } },
    },
  },
  '/submissions/{submissionId}/grade': {
    patch: {
      tags: ['Assignments'],
      summary: 'Grade a student submission (0 <= score <= assignment.maxScore)',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'submissionId', in: 'path', required: true, schema: { type: 'string' } }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['score'],
              properties: {
                score: { type: 'number', minimum: 0 },
                feedback: { type: 'string' },
              },
            },
          },
        },
      },
      responses: {
        200: { description: 'Submission graded successfully' },
        400: { description: 'Score exceeds assignment.maxScore' },
      },
    },
  },
};

export default track2Paths;
