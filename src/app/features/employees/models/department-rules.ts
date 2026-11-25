// Minimum monthly salary per department id (matches db.json: 1 Engineering, 2 HR, 3 Finance).
export const DEPARTMENT_MIN_SALARY: Readonly<Record<number, number>> = {
    1: 40000,
    2: 30000,
    3: 35000,
};