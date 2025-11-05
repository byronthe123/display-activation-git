import { TYPES } from "tedious";
import { db } from "../db";
import { utils } from "../utils";

test('completeActivation', async () => {
    const data = {
        code: '12345',
        userId: 'byron@test.com',
        apiKey: 'this-is-a-random-key',
        apiUrl: 'test test test',
        settings: { unit: 'test' }
    }

    const {
        code, userId, apiKey, apiUrl, settings
    } = data;

    // const result = await db.raw(
    //     `EXEC sp_CompleteActivation 
    //             @Code = ?, 
    //             @UserId = ?, 
    //             @ApiKey = ?, 
    //             @ApiUrl = ?, 
    //             @Settings = ?`,
    //     [code, userId, apiKey, apiUrl, JSON.stringify(settings || {})]
    // );

    const [result] = await utils.asyncProcedure('sp_CompleteActivation', [{
        name: 'Code',
        type: TYPES.VarChar,
        value: code
    }, {
        name: 'UserId',
        type: TYPES.VarChar,
        value: userId
    }, {
        name: 'ApiKey',
        type: TYPES.VarChar,
        value: apiKey
    }, {
        name: 'ApiUrl',
        type: TYPES.VarChar,
        value: apiUrl
    }, {
        name: 'Settings',
        type: TYPES.VarChar,
        value: JSON.stringify(settings)
    }])

    console.log(result);
    console.log(result.device_id);
    expect(result).toBeTruthy();
});
